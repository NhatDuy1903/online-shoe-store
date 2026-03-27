/*
 Simple client-side auth (demo). Keeps previous register/login/logout/currentUser functions.
 Adds:
  - Auth.facebookLogin(): redirect to FB OAuth (replace APP_ID / redirect_uri)
  - Auth.requestPasswordReset(email): create demo token and "send" (stored in localStorage)
  - Auth.resetPassword(email, token, newPassword): apply new password if token matches
*/
const Auth = (function() {
    const USERS_KEY = 'site_users_v1';
    const SESSION_KEY = 'auth_user';
    const RESET_PREFIX = 'pwd_reset_';
    const ADMIN_USERNAMES = ['admin'];

    function _loadUsers() {
        try {
            const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
            // Initialize admin account if not exists
            if (!users.find(x => x.username === 'admin')) {
                const admin = {
                    id: 'admin_001',
                    name: 'Administrator',
                    username: 'admin',
                    password: 'abc123',
                    role: 'admin'
                };
                users.push(admin);
                _saveUsers(users);
            }
            return users;
        } catch {
            // Initialize with admin if storage is empty
            const admin = {
                id: 'admin_001',
                name: 'Administrator',
                username: 'admin',
                password: 'abc123',
                role: 'admin'
            };
            _saveUsers([admin]);
            return [admin];
        }
    }

    function _saveUsers(u) {
        localStorage.setItem(USERS_KEY, JSON.stringify(u));
    }

    function register({
        name,
        username,
        password
    }) {
        const users = _loadUsers();
        if (users.find(x => x.username === username)) return {
            ok: false,
            error: 'Tài khoản đã tồn tại'
        };
        const role = ADMIN_USERNAMES.includes(username) ? 'admin' : 'user';
        const user = {
            id: 'u' + Date.now(),
            name,
            username,
            password,
            role
        };
        users.push(user);
        _saveUsers(users);
        localStorage.setItem(SESSION_KEY, JSON.stringify({
            id: user.id,
            name: user.name,
            username: user.username,
            role
        }));
        return {
            ok: true,
            user
        };
    }

    function login({
        username,
        password
    }) {
        const users = _loadUsers();
        const u = users.find(x => x.username === username && x.password === password);
        if (!u) return {
            ok: false,
            error: 'Tài khoản hoặc mật khẩu sai'
        };
        const role = u.role || (ADMIN_USERNAMES.includes(username) ? 'admin' : 'user');
        u.role = role;
        _saveUsers(users);
        localStorage.setItem(SESSION_KEY, JSON.stringify({
            id: u.id,
            name: u.name,
            username: u.username,
            role
        }));
        return {
            ok: true,
            user: {
                id: u.id,
                name: u.name,
                username: u.username,
                role
            }
        };
    }

    function logout() {
        localStorage.removeItem(SESSION_KEY);
    }

    function currentUser() {
        try {
            return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
        } catch {
            return null;
        }
    }

    function isLoggedIn() {
        return !!currentUser();
    }

    function isAdmin() {
        const u = currentUser();
        return !!(u && (u.role === 'admin' || ADMIN_USERNAMES.includes(u.username)));
    }

    function requireAuth(redirectTo) {
        if (!isLoggedIn()) {
            const target = encodeURIComponent(redirectTo || location.pathname + location.search);
            location.href = `login.html?redirect=${target}`;
            return false;
        }
        return true;
    }

    // Facebook OAuth redirect helper (removed real OAuth) — keep as UI-only no-op
    function facebookLogin() {
        // intentionally no op for now; button remains visible on login form only for UI
        // you can later implement real OAuth here if needed
        alert('Đăng nhập bằng Facebook tạm thời không khả dụng.');
    }

    // password reset (demo) - stores a token in localStorage for the username
    function requestPasswordReset(username) {
        const users = _loadUsers();
        const u = users.find(x => x.username === username);
        if (!u) {
            // do not reveal whether username exists in real app; here return ok for UX
            return {
                ok: true,
                message: 'Nếu tài khoản tồn tại, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.'
            };
        }
        const token = Math.random().toString(36).slice(2, 10);
        localStorage.setItem(RESET_PREFIX + username, token);
        // In real app send email with a link: /reset-password.html?username=...&token=...
        return {
            ok: true,
            token,
            message: 'Reset token tạo (demo). Kiểm tra biến trả về trong JS.'
        };
    }

    function resetPassword(username, token, newPassword) {
        const expected = localStorage.getItem(RESET_PREFIX + username);
        if (!expected || expected !== token) return {
            ok: false,
            error: 'Token không hợp lệ hoặc đã hết hạn.'
        };
        let users = _loadUsers();
        const u = users.find(x => x.username === username);
        if (!u) return {
            ok: false,
            error: 'Người dùng không tồn tại.'
        };
        u.password = newPassword;
        _saveUsers(users);
        localStorage.removeItem(RESET_PREFIX + username);
        return {
            ok: true
        };
    }

    return {
        register,
        login,
        logout,
        currentUser,
        isLoggedIn,
        isAdmin,
        requireAuth,
        facebookLogin,
        requestPasswordReset,
        resetPassword
    };
})();