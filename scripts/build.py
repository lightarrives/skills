"""Validate editable resources and build a local static resource export."""
import argparse, hashlib, io, json, os, pathlib, re, shutil, zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
def sha(body):return hashlib.sha256(body).hexdigest()
def dump(path,data):
    path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
def zip_bytes(files):
    output=io.BytesIO()
    with zipfile.ZipFile(output,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for name,body,mode in files:
            i=zipfile.ZipInfo(name,(2020,1,1,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;i.external_attr=(0o100000|mode)<<16;z.writestr(i,body)
    return output.getvalue()
def skill_files(folder):
    paths = []
    for parent, directories, filenames in os.walk(folder):
        # Example projects may have dependencies installed for local previews.
        directories[:] = [name for name in directories if name != 'node_modules']
        for name in directories + filenames:
            path = pathlib.Path(parent) / name
            if path.is_symlink():
                raise ValueError('Symlink not allowed: ' + str(path))
        paths.extend(pathlib.Path(parent) / name for name in filenames)
    return sorted(paths)
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');ap.add_argument('--local',action='store_true');args=ap.parse_args()
    config=json.loads((ROOT/'resource.json').read_text());repo=config['repository']
    if not re.fullmatch(r'[\w.-]+/[\w.-]+',repo):raise ValueError('Invalid repository')
    stage=ROOT/'_site.next';shutil.rmtree(stage,ignore_errors=True);stage.mkdir()
    (stage/'packages').mkdir();shutil.copytree(ROOT/'assets',stage/'assets')
    catalogs={name:json.loads((ROOT/'catalog/v1'/f'{name}.json').read_text()) for name in ['skills']}
    skills=catalogs['skills']['data']['items']
    def unique(rows,key):
        values=[r[key] for r in rows]
        if len(set(values))!=len(values):raise ValueError('Duplicate '+key)
        return set(values)
    skill_ids=unique(skills,'skill_uuid');unique(skills,'code')
    forbidden=re.compile(rb'(?<![A-Za-z0-9_])(?:sk-[A-Za-z0-9_-]{30,}|gh[pousr]_[A-Za-z0-9]{30,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|AKIA[A-Z0-9]{16})')
    for item in skills:
        code=item['code'];version=item['latest_version']
        if not re.fullmatch(r'[A-Za-z0-9_-]+',code):raise ValueError('Unsafe skill code')
        source=pathlib.PurePosixPath(item.get('source_path','skills/'+code))
        if source.is_absolute() or '..' in source.parts or '\\' in str(source) or not str(source).startswith('skills/'):raise ValueError('Unsafe source path')
        folder=ROOT/source
        if folder.is_symlink() or not folder.resolve().is_relative_to((ROOT/'skills').resolve()):raise ValueError('Skill source escapes skill root')
        files=[];seen=set()
        for path in skill_files(folder):
            if not path.is_file():continue
            name=path.relative_to(folder).as_posix()
            if any(p in ('','.','..') for p in name.split('/')) or '\\' in name or name.lower() in seen:raise ValueError('Unsafe/duplicate path')
            seen.add(name.lower());body=path.read_bytes()
            if forbidden.search(body):raise ValueError('Credential-like content in '+code+'/'+name)
            files.append((name,body,0o755 if path.stat().st_mode&0o111 else 0o644))
        if 'skill.md' not in seen or len(files)>20000 or sum(len(b) for _,b,_ in files)>100*1024*1024:raise ValueError('Invalid skill source: '+code)
        inner=zip_bytes(files)
        if len(inner)>50*1024*1024:raise ValueError('Skill package too large')
        manifest={'format_version':1,'skills':[{'code':code,'version':{'version':version,'package_path':'skill.zip','package_sha256':sha(inner)}}]}
        outer=zip_bytes([('manifest.json',json.dumps(manifest).encode(),0o644),('skill.zip',inner,0o644)])
        digest=sha(outer);filename=f'{code}-{digest}.zip';(stage/'packages'/filename).write_bytes(outer)
        item['bundle_sha256']=digest;item['bundle_url']='packages/'+filename
    for rows,field in [(skills,'icon_url')]:
        for item in rows:
            value=item.get(field,'')
            if not value:continue
            path=pathlib.PurePosixPath(value)
            if path.is_absolute() or '..' in path.parts or not value.startswith('assets/'):raise ValueError('Non-local image')
            body=(stage/path).read_bytes()
            if sha(body) not in (path.stem, path.parent.name):raise ValueError('Image digest mismatch')
    examples=json.loads((ROOT/'examples/manifest.json').read_text())
    if set(examples)!={item['code'] for item in skills}:raise ValueError('Examples must match published skills')
    referenced={'manifest.json'}
    external_path=ROOT/'examples/external-media.json'
    # 体积大的官方预览不进仓库，只登记名称、摘要和大小，发布时从本机媒体目录上传到 OSS。
    external=json.loads(external_path.read_text()) if external_path.exists() else {}
    if external:referenced.add('external-media.json')
    safe=re.compile(r'[A-Za-z0-9][A-Za-z0-9._-]*')
    for name,meta in external.items():
        if not safe.fullmatch(name) or not re.fullmatch(r'[a-f0-9]{64}',meta['sha256']) or not 0<meta['size']<=100*1024*1024:raise ValueError('Invalid external media: '+name)
        if (ROOT/'examples'/name).exists():raise ValueError('External media must not be in repository: '+name)
    used_external=set()
    def verify_video(code,example):
        templates=example.get('templates') or []
        if not templates:raise ValueError('Video example without templates: '+code)
        unique(templates,'code')
        if example['prompt']!=templates[0]['prompt']:raise ValueError('Default prompt must be the first template: '+code)
        for t in templates:
            if not t.get('name') or not t.get('prompt') or not t.get('videos'):raise ValueError('Invalid template: '+code+'/'+t.get('code',''))
            verify_example(t['cover'],t['cover_sha256'])
            for v in t['videos'].values():
                verify_example(v['asset'],v['sha256'])
                if (ROOT/'examples'/v['asset']).stat().st_size>100*1024*1024:raise ValueError('Example video too large: '+v['asset'])
        library=example.get('library')
        if not library:return
        if library['kind'] not in ('components','templates'):raise ValueError('Invalid library kind: '+code)
        verify_example(library['items'],library['items_sha256'])
        items=json.loads((ROOT/'examples'/library['items']).read_text())['items']
        if len(items)!=library['total'] or len({i['id'] for i in items})!=len(items):raise ValueError('Library count mismatch: '+code)
        groups={}
        for i in items:
            for key in ('id','title','group','type','prompt'):
                if not isinstance(i.get(key),str) or not i[key].strip():raise ValueError('Invalid library item: '+code+'/'+str(i.get('id')))
            groups[i['group']]=groups.get(i['group'],0)+1
            if i.get('template') and i['template'] not in {t['code'] for t in templates}:raise ValueError('Unknown template: '+code+'/'+i['id'])
            for field in ('poster','video'):
                name=i.get(field)
                if not name:continue
                if name in external:
                    if external[name]['sha256']!=i[field+'_sha256']:raise ValueError('External media digest mismatch: '+name)
                    used_external.add(name)
                else:verify_example(name,i[field+'_sha256'])
        if {g['name']:g['count'] for g in library['groups']}!=groups:raise ValueError('Library groups mismatch: '+code)
    def verify_example(name,digest):
        path=pathlib.PurePosixPath(name)
        if path.is_absolute() or '..' in path.parts or '\\' in name:raise ValueError('Unsafe example path')
        file=ROOT/'examples'/path
        if file.is_symlink() or not file.resolve().is_relative_to((ROOT/'examples').resolve()):raise ValueError('Example escapes root')
        if sha(file.read_bytes())!=digest:raise ValueError('Example digest mismatch: '+name)
        referenced.add(name)
    for item in skills:
        example=examples[item['code']]
        if example['prompt']!=item['usage_example']:raise ValueError('Example prompt mismatch: '+item['code'])
        if not example['pages'] or not example['files']:raise ValueError('Empty example')
        for page in example['pages']:
            for key in ('image','thumbnail'):verify_example(page[key],page[key+'_sha256'])
        for file in example['files'].values():verify_example(file['asset'],file['sha256'])
        if example.get('kind')=='video':verify_video(item['code'],example)
    if used_external!=set(external):raise ValueError('Unused external media: '+str(set(external)-used_external))
    actual={p.relative_to(ROOT/'examples').as_posix() for p in (ROOT/'examples').rglob('*') if p.is_file()}
    if actual!=referenced:raise ValueError('Unreferenced example files: '+str(actual-referenced))
    shutil.copytree(ROOT/'examples',stage/'examples')
    for name,data in catalogs.items():
        data['data']['total']=len(data['data']['items']);dump(stage/'catalog/v1'/f'{name}.json',data)
    (stage/'index.html').write_text('<!doctype html><meta charset="utf-8"><title>ReadyAgent 官方技能</title><h1>ReadyAgent 官方技能</h1><p>技能目录、图标与版本化技能包。</p>')
    (stage/'.nojekyll').touch()
    if args.check:shutil.rmtree(stage)
    else:
        shutil.rmtree(ROOT/'_site',ignore_errors=True);stage.rename(ROOT/'_site')
    print(f'Validated {len(skills)} skills; {len(list((ROOT/"assets").rglob("*.*")))} images')
if __name__=='__main__':main()
