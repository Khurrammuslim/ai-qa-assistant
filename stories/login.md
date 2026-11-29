# Login

As a registered user, I want to log in with my email and password so that I can access my dashboard.

Acceptance criteria:
- Email must be a valid email format.
- Password must be at least 8 characters.
- Valid credentials redirect the user to /dashboard.
- Invalid credentials show the error "Invalid email or password" and the user stays on the login page.
- After 5 failed attempts in a row the account is locked for 15 minutes.
- A "Show password" toggle reveals and hides the password field.
