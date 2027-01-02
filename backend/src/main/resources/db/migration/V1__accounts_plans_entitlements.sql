-- Accounts, plans, subscriptions and entitlements (07-backend-api-and-data-model.md, section 3).
-- Flyway owns the schema; Hibernate only validates it (spring.jpa.hibernate.ddl-auto=validate).

CREATE TABLE users (
    id            UUID         PRIMARY KEY,
    -- Stored lowercased by the application; the unique index also guards against mixed-case duplicates.
    email         VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    status        VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT users_status_ck CHECK (status IN ('ACTIVE', 'DISABLED'))
);
CREATE UNIQUE INDEX users_email_uk ON users (lower(email));

CREATE TABLE plans (
    id               UUID         PRIMARY KEY,
    code             VARCHAR(50)  NOT NULL,
    display_name     VARCHAR(100) NOT NULL,
    billing_interval VARCHAR(10)  NOT NULL,
    -- Amount in the currency's minor unit (cents), so money is never a floating-point value.
    price_minor      BIGINT       NOT NULL,
    currency         CHAR(3)      NOT NULL,
    active           BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT plans_code_uk UNIQUE (code),
    CONSTRAINT plans_interval_ck CHECK (billing_interval IN ('NONE', 'MONTH', 'YEAR')),
    CONSTRAINT plans_price_ck CHECK (price_minor >= 0)
);

CREATE TABLE subscriptions (
    id                       UUID         PRIMARY KEY,
    user_id                  UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    plan_id                  UUID         NOT NULL REFERENCES plans (id),
    provider                 VARCHAR(20)  NOT NULL,
    provider_subscription_id VARCHAR(255) NOT NULL,
    status                   VARCHAR(20)  NOT NULL,
    current_period_start     TIMESTAMPTZ,
    current_period_end       TIMESTAMPTZ,
    cancel_at_period_end     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at               TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at               TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT subscriptions_provider_ck CHECK (provider IN ('STRIPE', 'RAZORPAY')),
    CONSTRAINT subscriptions_status_ck CHECK (status IN ('INCOMPLETE', 'TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELED')),
    -- A webhook for the same provider subscription must update one row, never create a second.
    CONSTRAINT subscriptions_provider_uk UNIQUE (provider, provider_subscription_id),
    CONSTRAINT subscriptions_period_ck CHECK (current_period_end IS NULL OR current_period_start IS NULL
                                              OR current_period_end > current_period_start)
);
CREATE INDEX subscriptions_user_idx ON subscriptions (user_id);

CREATE TABLE entitlements (
    id                     UUID         PRIMARY KEY,
    user_id                UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    feature_code           VARCHAR(100) NOT NULL,
    -- NULL means unlimited.
    quota                  INTEGER,
    period                 VARCHAR(10)  NOT NULL DEFAULT 'NONE',
    valid_from             TIMESTAMPTZ  NOT NULL DEFAULT now(),
    -- NULL means open-ended.
    valid_to               TIMESTAMPTZ,
    source_subscription_id UUID         REFERENCES subscriptions (id) ON DELETE SET NULL,
    created_at             TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT entitlements_quota_ck CHECK (quota IS NULL OR quota >= 0),
    CONSTRAINT entitlements_period_ck CHECK (period IN ('NONE', 'DAY', 'MONTH')),
    CONSTRAINT entitlements_validity_ck CHECK (valid_to IS NULL OR valid_to > valid_from)
);
CREATE INDEX entitlements_user_feature_idx ON entitlements (user_id, feature_code);

-- The Free plan exists from day one. Paid plans and prices are added with billing (Task 11),
-- after the pricing in 06-monetization.md is decided.
INSERT INTO plans (id, code, display_name, billing_interval, price_minor, currency)
VALUES ('00000000-0000-0000-0000-000000000001', 'FREE', 'Free', 'NONE', 0, 'USD');
