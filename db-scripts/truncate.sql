-- SparkTech Engineering — Truncate all tables (keeps schema, wipes data)
USE sparktechengg;
SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE audit_logs;
TRUNCATE TABLE password_reset_tokens;
TRUNCATE TABLE attendance;
TRUNCATE TABLE users;
TRUNCATE TABLE employees;

TRUNCATE TABLE sales;
TRUNCATE TABLE purchases;
TRUNCATE TABLE labour_payments;
TRUNCATE TABLE material_inward;
TRUNCATE TABLE site_expenses;
TRUNCATE TABLE inward_challan;
TRUNCATE TABLE outward_challan;

TRUNCATE TABLE files;
TRUNCATE TABLE permissions;

TRUNCATE TABLE parties;
TRUNCATE TABLE items;
TRUNCATE TABLE gst_rates;
TRUNCATE TABLE sites;
TRUNCATE TABLE roles;

SET FOREIGN_KEY_CHECKS = 1;
