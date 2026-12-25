@echo off
chcp 65001 >nul
rem ============================================================
rem  HPのデータ（GitHub の文章 ＋ R2 の画像・音）を PC にそろえる
rem  ・PC の HPデータ フォルダに「ネットにあって PC にないもの」を足すだけ。PC のファイルは消しません
rem  ・最初の1回だけ rclone の設定が必要（下の「はじめての準備」）
rem ============================================================
set "DEST=F:\AIホームページ制作\HPデータ"
set "RCLONE=%~dp0rclone.exe"
if not exist "%RCLONE%" set "RCLONE=rclone"

echo.
echo [1/2] 文章（GitHub）を取ってきます...
set "TMPD=%TEMP%\opsm-hpdata"
if exist "%TMPD%" rmdir /s /q "%TMPD%"
mkdir "%TMPD%"
curl -sL https://codeload.github.com/opsmopsm/opsm/tar.gz/refs/heads/main -o "%TMPD%\main.tar.gz" || goto :err
tar -xzf "%TMPD%\main.tar.gz" -C "%TMPD%" opsm-main/hpdata || goto :err
rem 新しいものだけコピー（PC 側の方が新しいファイルは上書きしない）
robocopy "%TMPD%\opsm-main\hpdata" "%DEST%" /E /XO /NFL /NDL /NJH /NP >nul
echo     OK

echo.
echo [2/2] 画像・音（R2）を取ってきます...
"%RCLONE%" copy r2:opsm-media/hpdata "%DEST%" --update --progress || goto :err
echo     OK

echo.
echo そろいました： %DEST%
rmdir /s /q "%TMPD%"
pause
exit /b 0

:err
echo.
echo うまくいきませんでした。上のメッセージを Claude に見せてください。
echo （rclone が見つからない・未設定のときは、このファイルの「はじめての準備」を見てください）
pause
exit /b 1

rem ---------------- はじめての準備（1回だけ） ----------------
rem 1. https://rclone.org/downloads/ から Windows 版を入れ、rclone.exe をこの bat と同じフォルダに置く
rem 2. コマンドプロンプトで:  rclone config
rem      n（新規）→ 名前: r2 → Storage: s3 → provider: Cloudflare
rem      access_key_id / secret_access_key: R2 の API トークン画面に出た2つ
rem      endpoint: https://<アカウントID>.r2.cloudflarestorage.com
rem      ほかは Enter のままでOK
