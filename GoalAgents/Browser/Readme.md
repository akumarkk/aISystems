###### start chrome browser
```
Start-Process "$env:LOCALAPPDATA\ms-playwright\chromium-1255\chrome-win64\chrome.exe" -ArgumentList "--remote-debugging-port=9222", "--user-data-dir=$env:TEMP\pw-cdp-9222", "--no-first-run", "--no-default-browser-check", "about:blank"


```
