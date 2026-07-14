-- SparkTech Engineering Schema (DDL)
-- Reconciled against old/app-ui/src/data/*.json and old/app-api/src/schema.ts (GraphQL SDL)
CREATE DATABASE IF NOT EXISTS sparktechengg
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sparktechengg;

-- ROLES
CREATE TABLE roles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description VARCHAR(255) NULL,
  status ENUM('ACTIVE','INACTIVE','DELETED') DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE permissions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role_id BIGINT UNSIGNED,
  permission_code VARCHAR(100) NOT NULL,
  permission_name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_permissions_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  UNIQUE KEY uk_role_permission (role_id, permission_code)
);

-- SITES (referenced by employees, so created before them)
CREATE TABLE sites (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  status ENUM('ACTIVE','INACTIVE','DELETED') DEFAULT 'ACTIVE',
  created_by VARCHAR(255),
  updated_by VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_sites_name UNIQUE (name)
);

-- EMPLOYEES
CREATE TABLE employees (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  first_name VARCHAR(60) NOT NULL,
  last_name VARCHAR(60) NOT NULL,
  email VARCHAR(190) NULL,
  phone VARCHAR(30) NULL,
  designation VARCHAR(120) NULL,
  site_id BIGINT UNSIGNED NULL,
  status ENUM('ACTIVE','INACTIVE','DELETED') DEFAULT 'ACTIVE',
  created_by VARCHAR(255),
  updated_by VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_employee_site FOREIGN KEY (site_id) REFERENCES sites(id)
);

-- USERS
CREATE TABLE users (
  email VARCHAR(190) NOT NULL PRIMARY KEY,
  password_hash VARCHAR(255) NOT NULL,
  employee_id VARCHAR(50) NOT NULL,
  role_id BIGINT UNSIGNED NOT NULL,
  last_login DATETIME NULL,
  status ENUM('ACTIVE','INACTIVE','DELETED') DEFAULT 'ACTIVE',
  created_by VARCHAR(255),
  updated_by VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_employee FOREIGN KEY (employee_id) REFERENCES employees(id),
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)
);

CREATE TABLE password_reset_tokens (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  token VARCHAR(255) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_prt_user FOREIGN KEY (email) REFERENCES users(email)
);

CREATE TABLE audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  action VARCHAR(40) NOT NULL,
  entity VARCHAR(60) NOT NULL,
  entity_id VARCHAR(60) NULL,
  detail VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_user FOREIGN KEY (email) REFERENCES users(email)
);

-- Single-row company profile. id is pinned to 1 so every read/write targets the same row.
CREATE TABLE settings (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY DEFAULT 1,
  company_name VARCHAR(190) NOT NULL,
  gstin VARCHAR(20) NULL,
  address VARCHAR(500) NULL,
  phone VARCHAR(30) NULL,
  email VARCHAR(190) NULL,
  updated_by VARCHAR(255),
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_settings_singleton CHECK (id = 1)
);

INSERT INTO settings (id, company_name) VALUES (1, 'Sparktech Engineering');

CREATE TABLE attendance (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_id VARCHAR(50) NOT NULL,
  attendance_date DATE NOT NULL,
  status ENUM('PRESENT','ABSENT','HALF_DAY','LEAVE','HOLIDAY') DEFAULT 'PRESENT',
  check_in DATETIME NULL,
  check_out DATETIME NULL,
  remarks VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_attendance (employee_id, attendance_date),
  CONSTRAINT fk_attendance_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- Leave allocations (12 casual / 12 sick / 15 paid days per year) are fixed
-- constants in the resolver, not a table — there's exactly one policy today.
CREATE TABLE leave_requests (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_id VARCHAR(50) NOT NULL,
  leave_type ENUM('CASUAL','SICK','PAID','UNPAID') NOT NULL DEFAULT 'CASUAL',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  days INT NOT NULL,
  reason VARCHAR(500) NULL,
  status ENUM('PENDING','APPROVED','REJECTED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  approved_by VARCHAR(255) NULL,
  approved_at DATETIME NULL,
  remarks VARCHAR(500) NULL,
  created_by VARCHAR(255) NULL,
  updated_by VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_leave_employee (employee_id),
  CONSTRAINT fk_leave_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- MASTERS
-- gstin is NOT unique: real data has the same GSTIN under multiple party
-- records (typo'd name variants of one company, and at least one case of
-- a genuine data-entry error assigning one GSTIN to two unrelated names).
CREATE TABLE parties (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(190) NOT NULL,
  gstin VARCHAR(20) NULL,
  status ENUM('ACTIVE','INACTIVE','DELETED') DEFAULT 'ACTIVE',
  created_by VARCHAR(255),
  updated_by VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Item.category is non-null in the GraphQL schema (category: String!)
CREATE TABLE items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(190) NOT NULL,
  category VARCHAR(60) NOT NULL,
  status ENUM('ACTIVE','INACTIVE','DELETED') DEFAULT 'ACTIVE',
  created_by VARCHAR(255),
  updated_by VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE gst_rates (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  rate DECIMAL(6,3) NULL,
  type VARCHAR(20) NULL,
  cgst_rate DECIMAL(6,3) NULL,
  sgst_rate DECIMAL(6,3) NULL,
  igst_rate DECIMAL(6,3) NULL,
  status ENUM('ACTIVE','INACTIVE','DELETED') DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE files (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  entity_type VARCHAR(50) NOT NULL,
  entity_id BIGINT UNSIGNED NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NULL,
  file_size BIGINT UNSIGNED NULL,
  file_path VARCHAR(1000) NOT NULL,
  uploaded_by VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- TRANSACTIONS

-- sales.json / purchases.json / GraphQL `BilledRecord` shape.
-- bill_no is NOT unique: real purchase records reuse bank reference numbers,
-- leave it blank, and even repeat under differently-spelled party names.
CREATE TABLE sales (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bill_no VARCHAR(50) NOT NULL,
  bill_date DATE NOT NULL,
  party_id BIGINT UNSIGNED NULL,
  party_name VARCHAR(190) NOT NULL,
  gstin VARCHAR(20) NULL,
  hsn_sac VARCHAR(40) NULL,
  taxable_amount DECIMAL(14,3) NULL,
  gst_rate_id BIGINT UNSIGNED NULL,
  cgst DECIMAL(14,3) NULL,
  sgst DECIMAL(14,3) NULL,
  igst DECIMAL(14,3) NULL,
  total_amount DECIMAL(14,3) NULL,
  fy_year VARCHAR(10) NOT NULL,
  site_name VARCHAR(120) NULL,
  is_deleted TINYINT(1) DEFAULT 0,
  created_by VARCHAR(255),
  updated_by VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sales_party FOREIGN KEY (party_id) REFERENCES parties(id),
  CONSTRAINT fk_sales_gst_rate FOREIGN KEY (gst_rate_id) REFERENCES gst_rates(id)
);

CREATE TABLE purchases (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bill_no VARCHAR(50) NOT NULL,
  bill_date DATE NOT NULL,
  party_id BIGINT UNSIGNED NULL,
  party_name VARCHAR(190) NOT NULL,
  gstin VARCHAR(20) NULL,
  hsn_sac VARCHAR(40) NULL,
  taxable_amount DECIMAL(14,3) NULL,
  gst_rate_id BIGINT UNSIGNED NULL,
  cgst DECIMAL(14,3) NULL,
  sgst DECIMAL(14,3) NULL,
  igst DECIMAL(14,3) NULL,
  total_amount DECIMAL(14,3) NULL,
  fy_year VARCHAR(10) NOT NULL,
  site_name VARCHAR(120) NULL,
  is_deleted TINYINT(1) DEFAULT 0,
  created_by VARCHAR(255),
  updated_by VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_purchases_party FOREIGN KEY (party_id) REFERENCES parties(id),
  CONSTRAINT fk_purchases_gst_rate FOREIGN KEY (gst_rate_id) REFERENCES gst_rates(id)
);

-- labourPayments.json / GraphQL `Labour`
CREATE TABLE labour_payments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pay_date DATE NOT NULL,
  labour VARCHAR(120) NOT NULL,
  no_of_labour INT NULL,
  work VARCHAR(190) NULL,
  rate_per_day DECIMAL(12,2) NULL,
  payment DECIMAL(14,3) NULL,
  site_name VARCHAR(120) NULL,
  is_deleted TINYINT(1) DEFAULT 0,
  created_by VARCHAR(255),
  updated_by VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- materialInward.json / GraphQL `MaterialInward` — no separate "material" field,
-- "description" is the item description and "payment" (not "amount") is the paid amount.
CREATE TABLE material_inward (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  in_date DATE NOT NULL,
  party_id BIGINT UNSIGNED NULL,
  party_name VARCHAR(190) NULL,
  description VARCHAR(255) NOT NULL,
  qty DECIMAL(14,3) NULL,
  unit VARCHAR(30) NULL,
  rate DECIMAL(14,3) NULL,
  payment DECIMAL(14,3) NULL,
  site_name VARCHAR(120) NULL,
  is_deleted TINYINT(1) DEFAULT 0,
  created_by VARCHAR(255),
  updated_by VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_mi_party FOREIGN KEY (party_id) REFERENCES parties(id)
);

-- siteExpenses.json / GraphQL `SiteExpense`
CREATE TABLE site_expenses (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  exp_date DATE NOT NULL,
  party_id BIGINT UNSIGNED NULL,
  party_name VARCHAR(190) NULL,
  item VARCHAR(190) NOT NULL,
  qty VARCHAR(40) NULL,
  payment DECIMAL(14,3) NULL,
  gst_invoice VARCHAR(60) NULL,
  site_name VARCHAR(120) NULL,
  is_deleted TINYINT(1) DEFAULT 0,
  created_by VARCHAR(255),
  updated_by VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_se_party FOREIGN KEY (party_id) REFERENCES parties(id)
);

-- inwardChallan.json / GraphQL `InwardChallan` — previously left commented out
-- in the old schema even though 85 records of live data (and a resolver) exist for it.
CREATE TABLE inward_challan (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  challan_no VARCHAR(50) NOT NULL,
  in_date DATE NOT NULL,
  description VARCHAR(255) NOT NULL,
  qty DECIMAL(14,3) NULL,
  unit VARCHAR(30) NOT NULL,
  thickness VARCHAR(30) NOT NULL,
  party_id BIGINT UNSIGNED NULL,
  party_name VARCHAR(190) NOT NULL,
  is_deleted TINYINT(1) DEFAULT 0,
  created_by VARCHAR(255),
  updated_by VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ic_party FOREIGN KEY (party_id) REFERENCES parties(id)
);

-- outwardChallan.json / GraphQL `OutwardChallan` — no separate "material" field,
-- "description" is the item description (non-null per the GraphQL type).
CREATE TABLE outward_challan (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  challan_no VARCHAR(50) NOT NULL,
  out_date DATE NOT NULL,
  description VARCHAR(255) NOT NULL,
  qty DECIMAL(14,3) NULL,
  thickness VARCHAR(30) NULL,
  party_id BIGINT UNSIGNED NULL,
  party_name VARCHAR(190) NOT NULL,
  input_wt_per_pc DECIMAL(14,4) NULL,
  total_wt DECIMAL(14,3) NULL,
  rate DECIMAL(14,3) NULL,
  total DECIMAL(14,3) NULL,
  is_deleted TINYINT(1) DEFAULT 0,
  created_by VARCHAR(255),
  updated_by VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_oc_party FOREIGN KEY (party_id) REFERENCES parties(id)
);

-- INDEXES

CREATE INDEX idx_employee_name ON employees(first_name, last_name);
CREATE INDEX idx_employee_email ON employees(email);

CREATE INDEX idx_party_name ON parties(name);
CREATE INDEX idx_party_gstin ON parties(gstin);

CREATE INDEX idx_site_name ON sites(name);

CREATE INDEX idx_audit_created ON audit_logs(created_at);
CREATE INDEX idx_audit_entity ON audit_logs(entity, entity_id);

CREATE INDEX idx_sales_bill_no ON sales(bill_no);
CREATE INDEX idx_sales_date ON sales(bill_date);
CREATE INDEX idx_sales_party_id ON sales(party_id);

CREATE INDEX idx_purchases_bill_no ON purchases(bill_no);
CREATE INDEX idx_purchases_date ON purchases(bill_date);
CREATE INDEX idx_purchases_party_id ON purchases(party_id);

CREATE INDEX idx_labour_payments_date ON labour_payments(pay_date);

CREATE INDEX idx_material_inward_date ON material_inward(in_date);
CREATE INDEX idx_material_inward_party_id ON material_inward(party_id);

CREATE INDEX idx_site_expenses_date ON site_expenses(exp_date);
CREATE INDEX idx_site_expenses_party_id ON site_expenses(party_id);

CREATE INDEX idx_inward_challan_no ON inward_challan(challan_no);
CREATE INDEX idx_inward_challan_date ON inward_challan(in_date);
CREATE INDEX idx_inward_challan_party_id ON inward_challan(party_id);

CREATE INDEX idx_outward_challan_no ON outward_challan(challan_no);
CREATE INDEX idx_outward_challan_date ON outward_challan(out_date);
CREATE INDEX idx_outward_challan_party_id ON outward_challan(party_id);

CREATE INDEX idx_files_entity ON files(entity_type, entity_id);
