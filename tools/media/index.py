"""R2 の中身から、データベースページ用の一覧 db/media.json を作る。

使い方: python tools/media/index.py <出力 media.json>
環境変数: R2_ACCOUNT_ID, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL
"""
import json, os, subprocess, sys

def list_all(bucket, prefix):
    ep = f"https://{os.environ['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com"
    out, token = [], None
    while True:
        cmd = ['aws', 's3api', 'list-objects-v2', '--bucket', bucket, '--prefix', prefix,
               '--endpoint-url', ep, '--region', 'auto', '--output', 'json']
        if token:
            cmd += ['--continuation-token', token]
        r = json.loads(subprocess.run(cmd, check=True, capture_output=True, text=True).stdout or '{}')
        out += r.get('Contents', [])
        token = r.get('NextContinuationToken')
        if not token:
            return out

def main(dst):
    bucket = os.environ.get('R2_BUCKET', 'opsm-media')
    base = os.environ.get('R2_PUBLIC_URL', '').rstrip('/') + '/'
    thumbs = {o['Key'] for o in list_all(bucket, 'thumbs/')}
    items = []
    for o in list_all(bucket, 'hpdata/'):
        k = o['Key']
        t = f'thumbs/{k}.webp'
        items.append({'k': k, 's': o['Size'], 'd': o['LastModified'][:10], **({'t': t} if t in thumbs else {})})
    items.sort(key=lambda i: (i['d'], i['k']), reverse=True)
    with open(dst, 'w', encoding='utf-8') as fp:
        json.dump({'base': base, 'items': items}, fp, ensure_ascii=False, separators=(',', ':'))
    print(f'media.json: {len(items)} 件')

if __name__ == '__main__':
    main(sys.argv[1])
