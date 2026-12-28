/* Aşgabat sürüjisi – Windows programmasy.
   Içindäki oýun sahypasyny (bir HTML faýl) kompýutere ýazýar we Chrome ýa-da Edge bilen aýratyn penjirede, doly ekranda açýar.
   Internet gerek däl, hiç zat ibermeýär, ulgama hiç zat gurmaýar: ähli faýllary %LOCALAPPDATA%\AsgabatSurujisi papkasynda. Ýygnamak: ./yap.sh */
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <shellapi.h>
#include <shlobj.h>
#include <stdio.h>
#include <wchar.h>
#include <zlib.h>
#include "oyun_boy.h" /* OYUN_BOY: açylan faýlyň baýty, OYUN_AD: crc32 (ýap.sh döredýär) */

#define UZ 1024
static const wchar_t *AD = L"Aşgabat sürüjisi";

static BOOL faylmy(const wchar_t *y) { DWORD a = GetFileAttributesW(y); return a != INVALID_FILE_ATTRIBUTES && !(a & FILE_ATTRIBUTE_DIRECTORY); }
static BOOL bitinmi(const wchar_t *y) { WIN32_FILE_ATTRIBUTE_DATA d; return GetFileAttributesExW(y, GetFileExInfoStandard, &d) && !d.nFileSizeHigh && d.nFileSizeLow == OYUN_BOY; }

/* gysylan sahypany aç: ilki .tmp, soňra adyny üýtget – ýarym faýl galmaýar */
static BOOL yaz(const wchar_t *yol) {
  HRSRC r = FindResourceW(NULL, L"OYUN", (LPCWSTR)RT_RCDATA); HGLOBAL g = r ? LoadResource(NULL, r) : NULL; const BYTE *p = g ? LockResource(g) : NULL; if (!p) return FALSE;
  wchar_t gec[UZ + 8]; swprintf(gec, UZ + 8, L"%ls.tmp", yol); HANDLE f = CreateFileW(gec, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL); if (f == INVALID_HANDLE_VALUE) return FALSE;
  static BYTE b[1 << 18]; z_stream z = {0}; z.next_in = (BYTE *)p; z.avail_in = SizeofResource(NULL, r); BOOL ol = inflateInit(&z) == Z_OK; int s = Z_OK;
  while (ol && s != Z_STREAM_END) { z.next_out = b; z.avail_out = sizeof b; s = inflate(&z, Z_NO_FLUSH); DWORD n = sizeof b - z.avail_out, y; ol = (s == Z_OK || s == Z_STREAM_END) && WriteFile(f, b, n, &y, NULL) && y == n; }
  inflateEnd(&z); if (!CloseHandle(f)) ol = FALSE; if (ol) ol = MoveFileExW(gec, yol, MOVEFILE_REPLACE_EXISTING); if (!ol) DeleteFileW(gec); return ol && bitinmi(yol);
}

/* Chromium esasly brauzer: ilki adaty ýerler, soňra "App Paths" */
static BOOL brauzer(wchar_t *y) {
  static const wchar_t *B[][2] = {{L"Google\\Chrome\\Application", L"chrome.exe"}, {L"Microsoft\\Edge\\Application", L"msedge.exe"}, {L"Yandex\\YandexBrowser\\Application", L"browser.exe"}, {L"BraveSoftware\\Brave-Browser\\Application", L"brave.exe"}, {L"Chromium\\Application", L"chrome.exe"}};
  static const wchar_t *K[] = {L"ProgramW6432", L"ProgramFiles", L"ProgramFiles(x86)", L"LOCALAPPDATA"}; const HKEY H[] = {HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE}; wchar_t k[UZ], a[UZ];
  for (int i = 0; i < 5; i++) {
    for (int j = 0; j < 4; j++) { DWORD n = GetEnvironmentVariableW(K[j], k, UZ); if (!n || n >= UZ) continue; if (swprintf(y, UZ, L"%ls\\%ls\\%ls", k, B[i][0], B[i][1]) > 0 && faylmy(y)) return TRUE; }
    for (int j = 0; j < 2 && i < 4; j++) {
      DWORD n = sizeof k; swprintf(a, UZ, L"SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\%ls", B[i][1]); if (RegGetValueW(H[j], a, NULL, RRF_RT_REG_SZ | RRF_RT_REG_EXPAND_SZ | RRF_NOEXPAND, NULL, k, &n)) continue;
      ExpandEnvironmentStringsW(k, a, UZ); wchar_t *p = a, *q; if (*p == L'"') { p++; if ((q = wcschr(p, L'"'))) *q = 0; } wcscpy(y, p); if (faylmy(y)) return TRUE;
    }
  } return FALSE;
}

/* C:\Users\Öwez\… -> file:///C:/Users/%C3%96wez/… */
static void salgy(const wchar_t *y, wchar_t *u) {
  char s[UZ * 3]; WideCharToMultiByte(CP_UTF8, 0, y, -1, s, sizeof s, NULL, NULL); u += swprintf(u, 16, L"file:///");
  for (const unsigned char *p = (const unsigned char *)s; *p; p++) if (*p == '\\') *u++ = L'/'; else if ((*p >= '0' && *p <= '9') || ((*p | 32) >= 'a' && (*p | 32) <= 'z') || strchr("-_.~:", *p)) *u++ = *p; else u += swprintf(u, 4, L"%%%02X", *p); *u = 0;
}

static void eskiSil(const wchar_t *papka, const wchar_t *taze) { // öňki wersiýanyň sahypasy
  wchar_t m[UZ + 16]; WIN32_FIND_DATAW d; swprintf(m, UZ + 16, L"%ls\\oyun-*.html*", papka); HANDLE h = FindFirstFileW(m, &d); if (h == INVALID_HANDLE_VALUE) return;
  do if (wcscmp(d.cFileName, taze)) { swprintf(m, UZ + 16, L"%ls\\%ls", papka, d.cFileName); DeleteFileW(m); } while (FindNextFileW(h, &d)); FindClose(h);
}

int WINAPI wWinMain(HINSTANCE i, HINSTANCE o, PWSTR a, int g) {
  (void)i; (void)o; (void)a; (void)g; static wchar_t kok[MAX_PATH], papka[UZ], oyun[UZ], br[UZ], url[UZ * 9 + 16], buy[UZ * 13]; const wchar_t *ad = L"oyun-" OYUN_AD L".html";
  if (FAILED(SHGetFolderPathW(NULL, CSIDL_LOCAL_APPDATA | CSIDL_FLAG_CREATE, NULL, 0, kok))) return 1; swprintf(papka, UZ, L"%ls\\AsgabatSurujisi", kok); CreateDirectoryW(papka, NULL); swprintf(oyun, UZ, L"%ls\\%ls", papka, ad);
  if (!bitinmi(oyun) && !yaz(oyun)) { MessageBoxW(NULL, L"Oýun faýlyny diske ýazyp bolmady. Diskde azyndan 100 MB boş ýer goýuň-da, gaýtadan synanyşyň.", AD, MB_ICONERROR | MB_SETFOREGROUND); return 1; } eskiSil(papka, ad);
  if (brauzer(br)) {
    salgy(oyun, url); swprintf(buy, UZ * 13, L"\"%ls\" --app=\"%ls#pc\" --start-fullscreen --user-data-dir=\"%ls\\profil\" --no-first-run --no-default-browser-check --disable-sync --disable-extensions --disable-features=Translate --force_high_performance_gpu --ignore-gpu-blocklist", br, url, papka);
    STARTUPINFOW s = {.cb = sizeof s}; PROCESS_INFORMATION p; if (CreateProcessW(br, buy, NULL, NULL, FALSE, 0, NULL, NULL, &s, &p)) { AllowSetForegroundWindow(p.dwProcessId); WaitForInputIdle(p.hProcess, 5000); CloseHandle(p.hThread); CloseHandle(p.hProcess); return 0; }
  }
  if ((INT_PTR)ShellExecuteW(NULL, L"open", oyun, NULL, NULL, SW_SHOWMAXIMIZED) > 32) return 0; // başga brauzer: adaty penjirede açylýar
  MessageBoxW(NULL, L"Oýny açmak üçin Google Chrome ýa-da Microsoft Edge gerek. Olaryň birini guruň-da, oýny gaýtadan açyň.", AD, MB_ICONINFORMATION | MB_SETFOREGROUND); return 1;
}
