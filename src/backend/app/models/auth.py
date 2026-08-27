from enum import StrEnum

from pydantic import BaseModel, EmailStr, field_validator, model_validator

# Defect #73 (related follow-up) — a curated list of well-known disposable/
# temporary email providers. This is a static denylist, not a live lookup
# service: it catches the common, well-known providers people actually reach
# for, but a determined attacker can always find a domain not on this list.
# Not a substitute for the email-confirmation gate in auth_service.py (the
# real fix for account-ownership verification) — this is a shallower,
# cheaper filter that rejects the obviously-disposable case at the door,
# before a confirmation email would even be sent.
DISPOSABLE_EMAIL_DOMAINS: frozenset[str] = frozenset(
    {
        "mailinator.com",
        "guerrillamail.com",
        "guerrillamail.info",
        "guerrillamail.biz",
        "guerrillamail.de",
        "guerrillamail.net",
        "guerrillamail.org",
        "guerrillamailblock.com",
        "sharklasers.com",
        "grr.la",
        "10minutemail.com",
        "10minutemail.net",
        "temp-mail.org",
        "tempmail.com",
        "tempmail.net",
        "throwawaymail.com",
        "throwam.com",
        "yopmail.com",
        "yopmail.fr",
        "yopmail.net",
        "trashmail.com",
        "trashmail.net",
        "trash-mail.com",
        "dispostable.com",
        "getnada.com",
        "fakeinbox.com",
        "fakemailgenerator.com",
        "maildrop.cc",
        "mailnesia.com",
        "mintemail.com",
        "mytemp.email",
        "spamgourmet.com",
        "spam4.me",
        "tempinbox.com",
        "mohmal.com",
        "emailondeck.com",
        "moakt.com",
        "incognitomail.com",
        "discard.email",
        "dropmail.me",
        "mail-temp.com",
        "tempmailo.com",
        "mailcatch.com",
        "byom.de",
        "jetable.org",
        "mailexpire.com",
        "temporary-mail.net",
        "tempr.email",
        "mail7.io",
        "tmpmail.org",
        "tmpeml.com",
        "33mail.com",
        "burnermail.io",
        "mailsac.com",
        "inboxkitten.com",
        "tempmailaddress.com",
        "emailfake.com",
        "correotemporal.org",
        "harakirimail.com",
        "mailtemporaire.fr",
        "wegwerfmail.de",
        "einrot.com",
        "nada.email",
    }
)


def _reject_disposable_email(value: str) -> str:
    domain = value.rsplit("@", 1)[-1].lower()
    if domain in DISPOSABLE_EMAIL_DOMAINS:
        raise ValueError("Disposable or temporary email addresses are not allowed.")
    return value


class Role(StrEnum):
    STUDENT = "student"
    PARENT = "parent"
    MENTOR = "mentor"
    ADMIN = "admin"


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: Role
    parental_consent: bool = False
    parent_email: EmailStr | None = None

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v

    @field_validator("email")
    @classmethod
    def email_not_disposable(cls, v: str) -> str:
        return _reject_disposable_email(v)

    @field_validator("parent_email")
    @classmethod
    def parent_email_not_disposable(cls, v: str | None) -> str | None:
        return _reject_disposable_email(v) if v else v

    @model_validator(mode="after")
    def student_requires_parental_consent(self) -> "RegisterRequest":
        # NFR-005: student age range 12–18 requires parental consent + a contact email.
        if self.role == Role.STUDENT and (not self.parental_consent or not self.parent_email):
            raise ValueError(
                "Student registration requires parental_consent=true and parent_email."
            )
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class MessageResponse(BaseModel):
    message: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    access_token: str
    refresh_token: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v
