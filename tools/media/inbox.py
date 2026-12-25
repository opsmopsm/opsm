"""受け取り口（inbox ブランチの inbox/ フォルダ）の中身を振り分ける。

- 画像・音・動画 → Cloudflare R2 の hpdata/<同じ場所> に元のまま入れ、画像と動画は一覧用の小さい webp（thumbs/）も作る
- 文章（.txt .md .json）→ main の hpdata/<同じ場所> にコピー（HPの文章は今までどおり GitHub が正本）

使い方: python tools/media/inbox.py <inboxフォルダ> <mainのhpdataフォルダ>
環境変数: R2_ACCOUNT_ID, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, R2_BUCKET
"""
import os, shutil, subprocess, sys, tempfile
from pathlib import Path

MEDIA = {'.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.jfif', '.bmp',
         '.mp3', '.wav', '.m4a', '.flac', '.ogg', '.mp4', '.mov', '.webm', '.mkv', '.psd', '.zip'}
IMAGE = {'.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.jfif', '.bmp'}
VIDEO = {'.mp4', '.mov', '.webm', '.mkv'}
TEXT = {'.txt', '.md', '.json', '.csv'}
AUDIO = {'.mp3', '.wav', '.m4a', '.flac', '.ogg'}
# HP を作るプログラム（build.py）が中身を読むコーナー。ここの画像・音は、R2 とは別に
# 軽くしたコピーを hpdata にも置く（ジャケット・試聴・キャラ画像などがHPに出るように）
BUILD_DIRS = ('01_音楽_music/', '03_動画_video/', '06_キャラ_chara/', '07_ストーリー_story/', '10_トピックス_topics/')

def light_copy(src: Path, out: Path, ext: str):
    """リポジトリが重くならないよう、画像は長辺1600px以下、音は先頭30秒にしてコピー（名前はそのまま）"""
    out.parent.mkdir(parents=True, exist_ok=True)
    if ext in IMAGE:
        from PIL import Image, ImageOps
        if src.stat().st_size <= 1_500_000:
            shutil.copyfile(src, out); return
        im = ImageOps.exif_transpose(Image.open(src))
        im.thumbnail((1600, 1600))
        if ext in ('.jpg', '.jpeg', '.jfif') and im.mode != 'RGB':
            im = im.convert('RGB')
        im.save(out, quality=88)
    elif ext in AUDIO:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(src), '-t', '30', '-af', 'afade=t=out:st=27:d=3', str(out)], check=True)

def s3(*args):
    ep = f"https://{os.environ['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com"
    subprocess.run(['aws', 's3', *args, '--endpoint-url', ep, '--region', 'auto', '--only-show-errors'], check=True)

def thumb(src: Path, dst: Path, ext: str) -> bool:
    from PIL import Image, ImageOps
    try:
        if ext in VIDEO:
            frame = dst.with_suffix('.png')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '1', '-i', str(src), '-frames:v', '1', str(frame)], check=True)
            src = frame
        im = Image.open(src)
        im = ImageOps.exif_transpose(im)
        im.thumbnail((640, 640))
        if im.mode not in ('RGB', 'RGBA'):
            im = im.convert('RGBA' if 'A' in im.getbands() else 'RGB')
        im.save(dst, 'WEBP', quality=80)
        return True
    except Exception as e:  # 壊れた画像などは一覧用を作らないだけ
        print(f'warn=一覧用の画像を作れませんでした: {src.name} ({e})')
        return False

def main(inbox: str, hpdata: str):
    inbox, hpdata = Path(inbox), Path(hpdata)
    bucket = os.environ.get('R2_BUCKET', 'opsm-media')
    tmp = Path(tempfile.mkdtemp())
    n_media = n_text = 0
    for f in sorted(p for p in inbox.rglob('*') if p.is_file()):
        rel = f.relative_to(inbox).as_posix()
        if any(part.startswith('.') for part in f.relative_to(inbox).parts):
            continue
        ext = f.suffix.lower()
        if ext in MEDIA:
            s3('cp', str(f), f's3://{bucket}/hpdata/{rel}')
            if ext in IMAGE or ext in VIDEO:
                t = tmp / (f.name + '.webp')
                if thumb(f, t, ext):
                    s3('cp', str(t), f's3://{bucket}/thumbs/hpdata/{rel}.webp', '--content-type', 'image/webp')
            if rel.startswith(BUILD_DIRS) and (ext in IMAGE or ext in AUDIO):
                light_copy(f, hpdata / rel, ext)
                print(f'text=hpdata/{rel}')  # HP の作り直しが必要、の印
            print(f'media=hpdata/{rel}')
            n_media += 1
        elif ext in TEXT:
            out = hpdata / rel
            out.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(f, out)
            print(f'text=hpdata/{rel}')
            n_text += 1
        else:
            print(f'warn=扱えない種類なので飛ばしました: {rel}')
    print(f'count_media={n_media}')
    print(f'count_text={n_text}')

if __name__ == '__main__':
    main(*sys.argv[1:3])
