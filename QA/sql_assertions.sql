-- SQL Assertions for RenBooks Application
-- These queries validate data integrity and business rules

-- 1. CURRENCY AND AMOUNT VALIDATIONS

-- Assert: All expense amounts are positive
SELECT 'FAIL: Negative expense amounts found' as assertion, COUNT(*) as count
FROM "Expense" 
WHERE amount <= 0;

-- Assert: All expense amounts have valid currency codes
SELECT 'FAIL: Invalid currency codes found' as assertion, COUNT(*) as count
FROM "Expense" 
WHERE currency NOT IN ('USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'JPY', 'CHF', 'CNY', 'SGD');

-- Assert: FX rates are positive
SELECT 'FAIL: Non-positive FX rates found' as assertion, COUNT(*) as count
FROM "Expense" 
WHERE fxRate <= 0;

-- Assert: Amount and amountBase are consistent with FX rate
SELECT 'FAIL: Amount/amountBase/FX rate inconsistency' as assertion, COUNT(*) as count
FROM "Expense" 
WHERE ABS(amount - (amountBase * fxRate)) > 0.01;

-- 2. PAYROLL MATHEMATICAL IDENTITIES

-- Assert: Net pay calculation is correct
SELECT 'FAIL: Incorrect net pay calculation' as assertion, COUNT(*) as count
FROM "Payroll" 
WHERE ABS(netPay - (grossPay - taxes - insurance - retirement - other)) > 0.01;

-- Assert: All payroll amounts are non-negative
SELECT 'FAIL: Negative payroll amounts found' as assertion, COUNT(*) as count
FROM "Payroll" 
WHERE grossPay < 0 OR taxes < 0 OR insurance < 0 OR retirement < 0 OR other < 0 OR netPay < 0;

-- 3. INVOICE MATHEMATICAL IDENTITIES

-- Assert: Invoice total calculation is correct
SELECT 'FAIL: Incorrect invoice total calculation' as assertion, COUNT(*) as count
FROM "Invoice" 
WHERE ABS(total - (subtotal + taxAmount)) > 0.01;

-- Assert: Tax amount calculation is correct
SELECT 'FAIL: Incorrect tax amount calculation' as assertion, COUNT(*) as count
FROM "Invoice" 
WHERE ABS(taxAmount - (subtotal * taxRate / 100)) > 0.01;

-- Assert: Invoice items sum to subtotal
SELECT 'FAIL: Invoice items do not sum to subtotal' as assertion, COUNT(*) as count
FROM "Invoice" i
WHERE ABS(i.subtotal - (
    SELECT COALESCE(SUM(ii.amount), 0)
    FROM "InvoiceItem" ii
    WHERE ii.invoiceId = i.id
)) > 0.01;

-- 4. TIME TRACKING VALIDATIONS

-- Assert: Time entries have valid hours (positive and reasonable)
SELECT 'FAIL: Invalid time entry hours' as assertion, COUNT(*) as count
FROM "TimeEntry" 
WHERE hours <= 0 OR hours > 24;

-- Assert: End time is after start time
SELECT 'FAIL: End time before start time' as assertion, COUNT(*) as count
FROM "TimeEntry" 
WHERE endTime IS NOT NULL AND endTime <= startTime;

-- Assert: Hours calculation matches start/end times
SELECT 'FAIL: Hours calculation mismatch' as assertion, COUNT(*) as count
FROM "TimeEntry" 
WHERE endTime IS NOT NULL 
AND ABS(hours - EXTRACT(EPOCH FROM (endTime - startTime)) / 3600) > 0.01;

-- 5. DATE VALIDATIONS

-- Assert: No future expenses (beyond reasonable buffer)
SELECT 'FAIL: Future expenses found' as assertion, COUNT(*) as count
FROM "Expense" 
WHERE date > CURRENT_DATE + INTERVAL '30 days';

-- Assert: No future time entries
SELECT 'FAIL: Future time entries found' as assertion, COUNT(*) as count
FROM "TimeEntry" 
WHERE date > CURRENT_DATE;

-- Assert: Leave request dates are valid
SELECT 'FAIL: Invalid leave request dates' as assertion, COUNT(*) as count
FROM "LeaveRequest" 
WHERE startDate >= endDate;

-- Assert: Project dates are valid
SELECT 'FAIL: Invalid project dates' as assertion, COUNT(*) as count
FROM "Project" 
WHERE endDate IS NOT NULL AND startDate >= endDate;

-- 6. REFERENTIAL INTEGRITY (Manual checks since FK constraints missing)

-- Assert: All expenses have valid employee references
SELECT 'FAIL: Orphaned expense employee references' as assertion, COUNT(*) as count
FROM "Expense" e
LEFT JOIN "Employee" emp ON e.employeeId = emp.id
WHERE emp.id IS NULL;

-- Assert: All expenses have valid company references
SELECT 'FAIL: Orphaned expense company references' as assertion, COUNT(*) as count
FROM "Expense" e
LEFT JOIN "Company" c ON e.companyId = c.id
WHERE c.id IS NULL;

-- Assert: All time entries have valid employee references
SELECT 'FAIL: Orphaned time entry employee references' as assertion, COUNT(*) as count
FROM "TimeEntry" t
LEFT JOIN "Employee" emp ON t.employeeId = emp.id
WHERE emp.id IS NULL;

-- Assert: All invoices have valid client references
SELECT 'FAIL: Orphaned invoice client references' as assertion, COUNT(*) as count
FROM "Invoice" i
LEFT JOIN "Client" c ON i.clientId = c.id
WHERE c.id IS NULL;

-- 7. BUSINESS RULE VALIDATIONS

-- Assert: Category names are unique per company
SELECT 'FAIL: Duplicate category names per company' as assertion, COUNT(*) as count
FROM (
    SELECT companyId, name, COUNT(*) as cnt
    FROM "Category"
    GROUP BY companyId, name
    HAVING COUNT(*) > 1
) duplicates;

-- Assert: Employee emails are unique per company
SELECT 'FAIL: Duplicate employee emails per company' as assertion, COUNT(*) as count
FROM (
    SELECT companyId, email, COUNT(*) as cnt
    FROM "Employee"
    GROUP BY companyId, email
    HAVING COUNT(*) > 1
) duplicates;

-- Assert: Invoice numbers are unique per company
SELECT 'FAIL: Duplicate invoice numbers per company' as assertion, COUNT(*) as count
FROM (
    SELECT companyId, "invoiceNumber", COUNT(*) as cnt
    FROM "Invoice"
    GROUP BY companyId, "invoiceNumber"
    HAVING COUNT(*) > 1
) duplicates;

-- 8. CURRENCY SPECIFIC VALIDATIONS (INR)

-- Assert: INR amounts are rounded to 2 decimal places
SELECT 'FAIL: INR amounts not properly rounded' as assertion, COUNT(*) as count
FROM "Expense" 
WHERE currency = 'INR' 
AND amount != ROUND(amount, 2);

-- Assert: INR payroll amounts are rounded to 2 decimal places
SELECT 'FAIL: INR payroll amounts not properly rounded' as assertion, COUNT(*) as count
FROM "Payroll" p
JOIN "Employee" e ON p.employeeId = e.id
JOIN "Company" c ON e.companyId = c.id
WHERE c.currency = 'INR' 
AND (p.grossPay != ROUND(p.grossPay, 2) 
     OR p.netPay != ROUND(p.netPay, 2)
     OR p.taxes != ROUND(p.taxes, 2)
     OR p.insurance != ROUND(p.insurance, 2)
     OR p.retirement != ROUND(p.retirement, 2)
     OR p.other != ROUND(p.other, 2));

-- 9. PERFORMANCE VALIDATIONS

-- Assert: No excessive data in single company
SELECT 'FAIL: Excessive data in single company' as assertion, COUNT(*) as count
FROM (
    SELECT companyId, COUNT(*) as expense_count
    FROM "Expense"
    GROUP BY companyId
    HAVING COUNT(*) > 10000
) large_companies;

-- Assert: No orphaned records
SELECT 'FAIL: Orphaned invoice items' as assertion, COUNT(*) as count
FROM "InvoiceItem" ii
LEFT JOIN "Invoice" i ON ii.invoiceId = i.id
WHERE i.id IS NULL;

-- 10. DATA QUALITY VALIDATIONS

-- Assert: No empty required fields
SELECT 'FAIL: Empty required fields found' as assertion, COUNT(*) as count
FROM "Expense" 
WHERE description IS NULL OR description = '' OR category IS NULL OR category = '';

-- Assert: No malformed email addresses
SELECT 'FAIL: Malformed email addresses' as assertion, COUNT(*) as count
FROM "Employee" 
WHERE email NOT LIKE '%@%.%' OR email LIKE '@%' OR email LIKE '%@' OR email LIKE '%.@%';

-- Assert: No negative quantities in invoice items
SELECT 'FAIL: Negative quantities in invoice items' as assertion, COUNT(*) as count
FROM "InvoiceItem" 
WHERE quantity <= 0 OR rate <= 0 OR amount <= 0;

-- 11. ACCOUNTING SPECIFIC VALIDATIONS

-- Assert: Client total billed/paid consistency
SELECT 'FAIL: Client total inconsistency' as assertion, COUNT(*) as count
FROM "Client" c
WHERE c."totalBilled" < c."totalPaid";

-- Assert: Project budget not exceeded (if budget exists)
SELECT 'FAIL: Project budget exceeded' as assertion, COUNT(*) as count
FROM "Project" p
WHERE p.budget IS NOT NULL 
AND p.budget < (
    SELECT COALESCE(SUM(e.amount), 0)
    FROM "Expense" e
    WHERE e.projectId = p.id
);

-- 12. AUDIT TRAIL VALIDATIONS

-- Assert: All records have creation timestamps
SELECT 'FAIL: Missing creation timestamps' as assertion, COUNT(*) as count
FROM "Expense" 
WHERE "createdAt" IS NULL;

-- Assert: Updated records have update timestamps
SELECT 'FAIL: Missing update timestamps' as assertion, COUNT(*) as count
FROM "Expense" 
WHERE "updatedAt" IS NULL AND "createdAt" != CURRENT_DATE;

-- 13. MFA VALIDATIONS

-- Assert: MFA enabled users have secrets
SELECT 'FAIL: MFA enabled without secret' as assertion, COUNT(*) as count
FROM "User" 
WHERE mfaEnabled = true AND (mfaSecret IS NULL OR mfaSecret = '');

-- Assert: MFA secrets are valid base32
SELECT 'FAIL: Invalid MFA secret format' as assertion, COUNT(*) as count
FROM "User" 
WHERE mfaSecret IS NOT NULL 
AND mfaSecret !~ '^[A-Z2-7]+=*$';

-- 14. ROLE VALIDATIONS

-- Assert: Valid role values
SELECT 'FAIL: Invalid role values' as assertion, COUNT(*) as count
FROM "User" 
WHERE role NOT IN ('SuperAdmin', 'Admin', 'Accountant', 'Employee', 'Manager');

-- Assert: Valid expense status values
SELECT 'FAIL: Invalid expense status values' as assertion, COUNT(*) as count
FROM "Expense" 
WHERE status NOT IN ('Draft', 'Pending', 'Approved', 'Rejected');

-- 15. CROSS-REFERENCE VALIDATIONS

-- Assert: Employee names match between expense and employee tables
SELECT 'FAIL: Employee name mismatch' as assertion, COUNT(*) as count
FROM "Expense" e
JOIN "Employee" emp ON e.employeeId = emp.id
WHERE e.employeeName != emp.name;

-- Assert: Project assignments have valid dates
SELECT 'FAIL: Invalid project assignment dates' as assertion, COUNT(*) as count
FROM "ProjectAssignment" 
WHERE startDate >= endDate AND endDate IS NOT NULL;

-- Summary query to check all assertions
SELECT 
    'TOTAL ASSERTIONS' as assertion,
    COUNT(*) as count
FROM (
    SELECT 1 FROM "Expense" WHERE amount <= 0
    UNION ALL
    SELECT 1 FROM "Expense" WHERE currency NOT IN ('USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'JPY', 'CHF', 'CNY', 'SGD')
    UNION ALL
    SELECT 1 FROM "Payroll" WHERE ABS(netPay - (grossPay - taxes - insurance - retirement - other)) > 0.01
    UNION ALL
    SELECT 1 FROM "Invoice" WHERE ABS(total - (subtotal + taxAmount)) > 0.01
    UNION ALL
    SELECT 1 FROM "TimeEntry" WHERE hours <= 0 OR hours > 24
    UNION ALL
    SELECT 1 FROM "LeaveRequest" WHERE startDate >= endDate
    UNION ALL
    SELECT 1 FROM "Project" WHERE endDate IS NOT NULL AND startDate >= endDate
) all_violations;
