-- Schema Constraints Migration
-- Add CHECK constraints and data validation rules aligned with input_to_db_mapping.csv

-- Expense table constraints
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_amount_max" CHECK ("amount" <= 999999.99);
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_description_length" CHECK (length("description") >= 1 AND length("description") <= 255);
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_category_length" CHECK (length("category") >= 1 AND length("category") <= 100);
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_merchant_length" CHECK ("merchant" IS NULL OR length("merchant") <= 100);
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_paymentMethod_length" CHECK (length("paymentMethod") >= 1 AND length("paymentMethod") <= 50);
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_notes_length" CHECK ("notes" IS NULL OR length("notes") <= 500);
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_currency_enum" CHECK ("currency" IN ('USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'));
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_fxRate_positive" CHECK ("fxRate" > 0 AND "fxRate" <= 1000);
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_date_not_future" CHECK ("date" <= CURRENT_DATE);

-- User table constraints (Authentication data)
ALTER TABLE "User" ADD CONSTRAINT "User_name_length" CHECK (length("name") >= 2 AND length("name") <= 100);
ALTER TABLE "User" ADD CONSTRAINT "User_email_length" CHECK (length("email") <= 255);

-- Employee table constraints (HR data)
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_name_length" CHECK (length("name") >= 2 AND length("name") <= 100);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_email_length" CHECK (length("email") <= 255);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_position_length" CHECK (length("position") >= 1 AND length("position") <= 100);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_department_length" CHECK (length("department") >= 1 AND length("department") <= 50);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_salary_positive" CHECK ("salary" > 0);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_salary_max" CHECK ("salary" <= 999999.99);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_hireDate_not_future" CHECK ("hireDate" <= CURRENT_DATE);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_phone_length" CHECK ("phone" IS NULL OR length("phone") <= 20);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_address_length" CHECK ("address" IS NULL OR length("address") <= 255);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_city_length" CHECK ("city" IS NULL OR length("city") <= 50);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_state_length" CHECK ("state" IS NULL OR length("state") <= 50);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_zipCode_length" CHECK ("zipCode" IS NULL OR length("zipCode") <= 10);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_country_length" CHECK ("country" IS NULL OR length("country") <= 50);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_dateOfBirth_age" CHECK ("dateOfBirth" IS NULL OR EXTRACT(YEAR FROM AGE("dateOfBirth")) BETWEEN 18 AND 100);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_maritalStatus_enum" CHECK ("maritalStatus" IS NULL OR "maritalStatus" IN ('Single', 'Married', 'Divorced', 'Widowed'));
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_nationality_length" CHECK ("nationality" IS NULL OR length("nationality") <= 50);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_paidTimeOff_range" CHECK ("paidTimeOff" >= 0 AND "paidTimeOff" <= 365);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_emergencyContactName_length" CHECK ("emergencyContactName" IS NULL OR (length("emergencyContactName") >= 2 AND length("emergencyContactName") <= 100));
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_emergencyContactPhone_length" CHECK ("emergencyContactPhone" IS NULL OR length("emergencyContactPhone") <= 20);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_emergencyContactRelationship_length" CHECK ("emergencyContactRelationship" IS NULL OR length("emergencyContactRelationship") <= 50);

-- Project table constraints
ALTER TABLE "Project" ADD CONSTRAINT "Project_name_length" CHECK (length("name") >= 1 AND length("name") <= 100);
ALTER TABLE "Project" ADD CONSTRAINT "Project_description_length" CHECK ("description" IS NULL OR length("description") <= 500);
ALTER TABLE "Project" ADD CONSTRAINT "Project_budget_positive" CHECK ("budget" IS NULL OR "budget" > 0);
ALTER TABLE "Project" ADD CONSTRAINT "Project_budget_max" CHECK ("budget" IS NULL OR "budget" <= 99999999.99);
ALTER TABLE "Project" ADD CONSTRAINT "Project_status_enum" CHECK ("status" IN ('Planning', 'Active', 'On Hold', 'Completed', 'Cancelled'));

-- TimeEntry table constraints
ALTER TABLE "TimeEntry" ADD CONSTRAINT "TimeEntry_date_not_future" CHECK ("date" <= CURRENT_DATE);
ALTER TABLE "TimeEntry" ADD CONSTRAINT "TimeEntry_hours_positive" CHECK ("hours" > 0 AND "hours" <= 24);
ALTER TABLE "TimeEntry" ADD CONSTRAINT "TimeEntry_description_length" CHECK (length("description") >= 1 AND length("description") <= 500);
ALTER TABLE "TimeEntry" ADD CONSTRAINT "TimeEntry_category_enum" CHECK ("category" IN ('Development', 'Design', 'Meeting', 'Planning', 'Testing', 'Documentation', 'Other'));

-- Invoice table constraints
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_invoiceNumber_length" CHECK (length("invoiceNumber") >= 1 AND length("invoiceNumber") <= 50);
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_issueDate_not_future" CHECK ("issueDate" <= CURRENT_DATE);
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_taxRate_range" CHECK ("taxRate" >= 0 AND "taxRate" <= 100);
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_paymentMethod_length" CHECK ("paymentMethod" IS NULL OR length("paymentMethod") <= 50);
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_notes_length" CHECK ("notes" IS NULL OR length("notes") <= 500);
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_status_enum" CHECK ("status" IN ('Draft', 'Sent', 'Paid', 'Overdue', 'Cancelled'));

-- InvoiceItem table constraints
ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_description_length" CHECK (length("description") >= 1 AND length("description") <= 255);
ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_quantity_positive" CHECK ("quantity" > 0 AND "quantity" <= 999999);
ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_rate_positive" CHECK ("rate" > 0 AND "rate" <= 999999.99);

-- Client table constraints
ALTER TABLE "Client" ADD CONSTRAINT "Client_name_length" CHECK (length("name") >= 1 AND length("name") <= 100);
ALTER TABLE "Client" ADD CONSTRAINT "Client_email_length" CHECK (length("email") <= 255);
ALTER TABLE "Client" ADD CONSTRAINT "Client_phone_length" CHECK ("phone" IS NULL OR length("phone") <= 20);
ALTER TABLE "Client" ADD CONSTRAINT "Client_address_length" CHECK ("address" IS NULL OR length("address") <= 255);
ALTER TABLE "Client" ADD CONSTRAINT "Client_taxId_length" CHECK ("taxId" IS NULL OR length("taxId") <= 20);
ALTER TABLE "Client" ADD CONSTRAINT "Client_paymentTerms_range" CHECK ("paymentTerms" >= 0 AND "paymentTerms" <= 365);
ALTER TABLE "Client" ADD CONSTRAINT "Client_status_enum" CHECK ("status" IN ('Active', 'Inactive', 'Archived'));

-- LeaveRequest table constraints
ALTER TABLE "LeaveRequest" ADD CONSTRAINT "LeaveRequest_startDate_future" CHECK ("startDate" >= CURRENT_DATE);
ALTER TABLE "LeaveRequest" ADD CONSTRAINT "LeaveRequest_days_positive" CHECK ("days" > 0 AND "days" <= 365);
ALTER TABLE "LeaveRequest" ADD CONSTRAINT "LeaveRequest_reason_length" CHECK (length("reason") >= 10 AND length("reason") <= 500);
ALTER TABLE "LeaveRequest" ADD CONSTRAINT "LeaveRequest_type_enum" CHECK ("type" IN ('Vacation', 'Sick', 'Personal', 'Maternity', 'Paternity', 'Bereavement', 'Other'));
ALTER TABLE "LeaveRequest" ADD CONSTRAINT "LeaveRequest_status_enum" CHECK ("status" IN ('Pending', 'Approved', 'Rejected', 'Cancelled'));

-- Company table constraints
ALTER TABLE "Company" ADD CONSTRAINT "Company_name_length" CHECK (length("name") >= 1 AND length("name") <= 100);
ALTER TABLE "Company" ADD CONSTRAINT "Company_domain_format" CHECK ("domain" IS NULL OR "domain" ~ '^[a-zA-Z0-9][a-zA-Z0-9\-]*[a-zA-Z0-9]*\.[a-zA-Z]{2,}$');
ALTER TABLE "Company" ADD CONSTRAINT "Company_domain_length" CHECK ("domain" IS NULL OR length("domain") <= 255);
ALTER TABLE "Company" ADD CONSTRAINT "Company_taxId_length" CHECK ("taxId" IS NULL OR length("taxId") <= 20);
ALTER TABLE "Company" ADD CONSTRAINT "Company_gstNumber_length" CHECK ("gstNumber" IS NULL OR length("gstNumber") <= 15);
ALTER TABLE "Company" ADD CONSTRAINT "Company_address_length" CHECK ("address" IS NULL OR length("address") <= 255);
ALTER TABLE "Company" ADD CONSTRAINT "Company_currency_enum" CHECK ("currency" IN ('USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'));
ALTER TABLE "Company" ADD CONSTRAINT "Company_timezone_format" CHECK ("timezone" ~ '^[\w\/]+$');
ALTER TABLE "Company" ADD CONSTRAINT "Company_industry_length" CHECK ("industry" IS NULL OR length("industry") <= 50);
ALTER TABLE "Company" ADD CONSTRAINT "Company_foundedYear_range" CHECK ("foundedYear" IS NULL OR ("foundedYear" >= 1800 AND "foundedYear" <= EXTRACT(YEAR FROM CURRENT_DATE)));
ALTER TABLE "Company" ADD CONSTRAINT "Company_status_enum" CHECK ("status" IN ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING', 'ARCHIVED'));

-- Add comments for documentation
COMMENT ON TABLE "Expense" IS 'Expense transactions with OCR data and approval workflow';
COMMENT ON TABLE "User" IS 'User authentication records with optional employee links';
COMMENT ON TABLE "Employee" IS 'Employee records with HR, personal, and benefits information';
COMMENT ON TABLE "Project" IS 'Project management with budget and resource allocation';
COMMENT ON TABLE "TimeEntry" IS 'Time tracking entries for project billing';
COMMENT ON TABLE "Invoice" IS 'Client invoices with line items and payment tracking';
COMMENT ON TABLE "Client" IS 'Client management for invoicing and project association';
COMMENT ON TABLE "LeaveRequest" IS 'Employee leave requests with approval workflow';
COMMENT ON TABLE "Company" IS 'Multi-tenant company configuration and settings';
