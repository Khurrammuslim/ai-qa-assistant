# Money transfer

As a bank customer, I want to transfer money to another account so that I can pay people.

Acceptance criteria:
- The amount must be greater than 0 and at most the available balance.
- The daily transfer limit is 5,000 EUR.
- The IBAN must be valid; an invalid IBAN shows "Invalid IBAN".
- After a successful transfer the balance is reduced by the amount and a confirmation with a reference number is shown.
- Transfers above 1,000 EUR require an SMS confirmation code.
- The user cannot transfer money to their own account.
