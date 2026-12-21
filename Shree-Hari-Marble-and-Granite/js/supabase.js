// Remove the old browser session on both entry points. Session cookies are server-only.
try {
    for (const suffix of ["", "-code-verifier", "-user"]) {
        localStorage.removeItem("shree-hari-admin-v1" + suffix);
    }
} catch { /* Storage may be disabled. */ }
