# RC-1 Workstation Inventory

Generated: 2026-05-31T12:28:47.870Z

## Host

- Host: padmimisilla
- Platform: win32 10.0.26200
- Architecture: x64
- NODE_OPTIONS: --use-system-ca

## Tool Inventory

| Tool | Status | Evidence |
| --- | --- | --- |
| node --version | passed | v22.22.3 |
| npm --version | missing | spawnSync npm.exe ENOENT |
| corepack --version | missing | spawnSync corepack.exe ENOENT |
| pnpm --version | missing | spawnSync pnpm.exe ENOENT |
| docker --version | passed | Docker version 29.4.3, build 055a478 |
| docker compose version | passed | Docker Compose version v5.1.3 |
| helm version --short | passed | v4.2.0+g0646808 |
| kubectl version --client | passed | Client Version: v1.36.1<br>Kustomize Version: v5.8.1 |
| git --version | passed | git version 2.54.0.windows.1 |
| openssl version | passed | OpenSSL 4.0.0 14 Apr 2026 (Library: OpenSSL 4.0.0 14 Apr 2026) |
| winget --version | passed | v1.28.240 |
| TLS registry trust | passed | HTTP 200 |

## PATH Audit

| Scope | Entry | Exists |
| --- | --- | --- |
| process | C:\Users\silla\AppData\Local\fnm_multishells\816_1780230525599 | yes |
| process | C:\Users\silla\AppData\Local\Microsoft\WindowsApps | yes |
| process | C:\Users\silla\AppData\Local\GitHubDesktop\bin | no |
| process | C:\Program Files\sf\bin | no |
| process | C:\Users\silla\AppData\Local\Programs\Microsoft VS Code\bin | yes |
| process | C:\bikeCard\sf\bin | no |
| process | C:\Users\silla\Git-2.43.0-64-bit | no |
| process | C:\Users\silla\Downloads | yes |
| process | C:\Users\silla\AppData\Local\Programs\Ollama | yes |
| process | C:\Users\silla\AppData\Roaming\npm | no |
| process | C:\Users\silla\AppData\Local\Microsoft\WinGet\Packages\Schniz.fnm_Microsoft.Winget.Source_8wekyb3d8bbwe | yes |
| process | C:\Users\silla\AppData\Local\Microsoft\WinGet\Packages\Helm.Helm_Microsoft.Winget.Source_8wekyb3d8bbwe\windows-amd64 | yes |
| process | C:\Users\silla\AppData\Local\Microsoft\WinGet\Packages\Kubernetes.kubectl_Microsoft.Winget.Source_8wekyb3d8bbwe | yes |
| process | C:\Program Files\Git\cmd | yes |
| process | C:\Program Files\FireDaemon OpenSSL 4\bin | yes |
| process | C:\Program Files\Docker\Docker\resources\bin | yes |
| process | C:\Program Files\FireDaemon OpenSSL 4\bin\ | yes |
| process | C:\windows\system32 | yes |
| process | C:\windows | yes |
| process | C:\windows\System32\Wbem | yes |
| process | C:\windows\System32\WindowsPowerShell\v1.0\ | yes |
| process | C:\windows\System32\OpenSSH\ | yes |
| process | C:\Users\silla\Git-2.43.0-64-bit.exe | yes |
| process | C:\Program Files\HP\HP One Agent | yes |
| process | C:\WINDOWS\system32 | yes |
| process | C:\WINDOWS | yes |
| process | C:\WINDOWS\System32\Wbem | yes |
| process | C:\WINDOWS\System32\WindowsPowerShell\v1.0\ | yes |
| process | C:\WINDOWS\System32\OpenSSH\ | yes |
| process | C:\Program Files\nodejs\ | yes |
| process | C:\Program Files\Git\cmd | yes |
| process | C:\Program Files\Docker\Docker\resources\bin | yes |

## Missing Tools

- npm --version
- corepack --version
- pnpm --version

## PATH Issues

- C:\Users\silla\AppData\Local\GitHubDesktop\bin
- C:\Program Files\sf\bin
- C:\bikeCard\sf\bin
- C:\Users\silla\Git-2.43.0-64-bit
- C:\Users\silla\AppData\Roaming\npm
