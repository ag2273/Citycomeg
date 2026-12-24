# Admins sign in with Google, against an email allowlist

A password would need slow hashing, which does not fit the free plan's CPU limit, plus reset flows. Admins sign in with Google instead, and only addresses in the `ADMIN_EMAILS` setting get in. The session is a signed cookie, so nothing about it is stored. Removing an address from the list locks that person out on their next request.
