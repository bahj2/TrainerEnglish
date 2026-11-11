# Auth testing (Emergent Google Auth)
- Seeded session: user_id test-user-1, session_token test_session_1 (see /app/memory/test_credentials.md)
- API: curl -H "Authorization: Bearer test_session_1" $URL/api/auth/me
- Browser: add cookie session_token=test_session_1 (domain = app host, path=/, httpOnly, secure, sameSite=None) then open /dashboard
- Users: db.users {user_id,email,name,picture}; sessions: db.user_sessions {user_id,session_token,expires_at}
