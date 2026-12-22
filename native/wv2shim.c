#define WIN32_LEAN_AND_MEAN
#include <windows.h>

extern const unsigned char _binary_wv2loader_bin_start[];
extern const unsigned char _binary_wv2loader_bin_end[];

static HMODULE g_mod;
static INIT_ONCE g_once = INIT_ONCE_STATIC_INIT;

static void exe_dir_or_temp(wchar_t *out, DWORD cch) {
    DWORD n = GetEnvironmentVariableW(L"LOCALAPPDATA", out, cch);
    if (n == 0 || n >= cch) {
        GetTempPathW(cch, out);
        return;
    }
    lstrcatW(out, L"\\ONLYLINK");
    CreateDirectoryW(out, NULL);
}

static BOOL CALLBACK load_once(PINIT_ONCE once, PVOID param, PVOID *ctx) {
    (void)once; (void)param; (void)ctx;
    wchar_t dir[MAX_PATH];
    wchar_t path[MAX_PATH];
    exe_dir_or_temp(dir, MAX_PATH);
    wsprintfW(path, L"%s\\WebView2Loader.dll", dir);

    const unsigned char *data = _binary_wv2loader_bin_start;
    DWORD size = (DWORD)(_binary_wv2loader_bin_end - _binary_wv2loader_bin_start);

    BOOL need_write = TRUE;
    HANDLE h = CreateFileW(path, GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE, NULL,
                           OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);
    if (h != INVALID_HANDLE_VALUE) {
        LARGE_INTEGER li;
        if (GetFileSizeEx(h, &li) && li.QuadPart == (LONGLONG)size) need_write = FALSE;
        CloseHandle(h);
    }
    if (need_write) {
        h = CreateFileW(path, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL);
        if (h != INVALID_HANDLE_VALUE) {
            DWORD written = 0;
            WriteFile(h, data, size, &written, NULL);
            CloseHandle(h);
        }
    }
    g_mod = LoadLibraryW(path);
    if (!g_mod) g_mod = LoadLibraryW(L"WebView2Loader.dll");
    return TRUE;
}

static void *sym(const char *name) {
    InitOnceExecuteOnce(&g_once, load_once, NULL, NULL);
    if (!g_mod) return NULL;
    return (void *)GetProcAddress(g_mod, name);
}

typedef HRESULT(__stdcall *pfn_env)(void *handler);
typedef HRESULT(__stdcall *pfn_env_opt)(const wchar_t *exe_dir, const wchar_t *user_data,
                                        void *options, void *handler);
typedef HRESULT(__stdcall *pfn_ver)(const wchar_t *exe_dir, wchar_t **version);
typedef HRESULT(__stdcall *pfn_ver_opt)(const wchar_t *exe_dir, void *options, wchar_t **version);
typedef HRESULT(__stdcall *pfn_cmp)(const wchar_t *v1, const wchar_t *v2, int *result);

HRESULT __stdcall __wrap_CreateCoreWebView2Environment(void *handler) {
    pfn_env f = (pfn_env)sym("CreateCoreWebView2Environment");
    if (!f) return E_FAIL;
    return f(handler);
}

HRESULT __stdcall __wrap_CreateCoreWebView2EnvironmentWithOptions(const wchar_t *exe_dir,
                                                                 const wchar_t *user_data,
                                                                 void *options, void *handler) {
    pfn_env_opt f = (pfn_env_opt)sym("CreateCoreWebView2EnvironmentWithOptions");
    if (!f) return E_FAIL;
    return f(exe_dir, user_data, options, handler);
}

HRESULT __stdcall __wrap_GetAvailableCoreWebView2BrowserVersionString(const wchar_t *exe_dir,
                                                                     wchar_t **version) {
    pfn_ver f = (pfn_ver)sym("GetAvailableCoreWebView2BrowserVersionString");
    if (!f) return E_FAIL;
    return f(exe_dir, version);
}

HRESULT __stdcall __wrap_GetAvailableCoreWebView2BrowserVersionStringWithOptions(
    const wchar_t *exe_dir, void *options, wchar_t **version) {
    pfn_ver_opt f = (pfn_ver_opt)sym("GetAvailableCoreWebView2BrowserVersionStringWithOptions");
    if (!f) return E_FAIL;
    return f(exe_dir, options, version);
}

HRESULT __stdcall __wrap_CompareBrowserVersions(const wchar_t *v1, const wchar_t *v2, int *result) {
    pfn_cmp f = (pfn_cmp)sym("CompareBrowserVersions");
    if (!f) return E_FAIL;
    return f(v1, v2, result);
}