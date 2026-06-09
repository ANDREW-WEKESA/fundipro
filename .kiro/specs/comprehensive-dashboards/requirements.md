# Comprehensive Dashboards System Requirements

## Introduction

FundiPro is a digital platform for artisans (fundis) in Kenya to manage their businesses. This requirements document defines three integrated dashboard systems that serve different stakeholders: Andrew (platform administrator), individual fundis (business owners), and public customers. The system provides real-time financial tracking, business analytics, and storefront functionality with a 2.5% platform commission model.

## Glossary

- **System**: FundiPro dashboards (Admin, Fundi, and Storefront)
- **Admin**: Andrew Wekesa, the platform owner who manages all fundis and commissions
- **Fundi**: An artisan business owner who uses the platform to track jobs, costs, and sales
- **Business**: A fundi's registered business profile (name, category, location)
- **Job**: A service or project offered by a fundi with associated costs and delivery
- **Sale**: A completed transaction with revenue and cost tracking
- **Gross Profit**: Sale amount minus direct job costs (materials, labour, delivery)
- **Commission**: 2.5% platform fee deducted from each sale
- **Net Profit**: Gross profit minus commission
- **Subscription**: Monthly payment (KES 500) for platform access
- **Storefront**: Public-facing shop displaying a fundi's products and services
- **Inquiry**: A customer request or interest in a product/service from the storefront
- **Expense**: A business overhead cost (rent, utilities, etc.)
- **Inventory**: Products available for sale or service offerings

---

## Requirements

### Requirement 1: Admin Dashboard - Overview and Platform Metrics

**User Story:** As Andrew (platform admin), I want to see all key platform metrics at a glance, so that I can monitor overall platform health and performance.

#### Acceptance Criteria

1. WHEN Andrew accesses the Admin Dashboard, THE System SHALL display a summary card showing the total number of fundis currently subscribed on the platform
2. WHEN viewing the Admin Dashboard, THE System SHALL display a summary card showing the number of fundis in trial status (subscription_status = 'trial')
3. WHEN viewing the Admin Dashboard, THE System SHALL display a summary card showing the number of fundis with active subscriptions (subscription_status = 'active')
4. WHEN viewing the Admin Dashboard, THE System SHALL display a summary card showing total gross sales volume across all fundis (sum of all sale_amount from sales table)
5. WHEN viewing the Admin Dashboard, THE System SHALL display a summary card showing total pending commissions (sum of commission amounts with status = 'pending')
6. WHEN viewing the Admin Dashboard, THE System SHALL calculate and display total commissions paid (sum of commission amounts with status = 'paid')
7. WHEN viewing the Admin Dashboard, THE System SHALL display the platform commission rate (2.5%) as a reference metric
8. THE System SHALL refresh all metrics every 30 seconds to provide near real-time updates

---

### Requirement 2: Admin Dashboard - Fundi Management Table

**User Story:** As Andrew, I want to view a detailed list of all fundis with their key metrics, so that I can track individual fundi performance and subscription status.

#### Acceptance Criteria

1. WHEN Andrew accesses the fundi list view, THE System SHALL display a table showing all fundis with columns: business name, category, location, subscription status, subscription plan, total sales, total expenditures, commission tracking, and action options
2. WHEN viewing the fundi table, THE System SHALL show each fundi's total sales revenue (sum of sale_amount for that business)
3. WHEN viewing the fundi table, THE System SHALL show each fundi's total expenditures (sum of total_amount from job_costs plus sum of amount from expenses for that business)
4. WHEN viewing the fundi table, THE System SHALL calculate and display total profit per fundi (total_sales - total_expenditures - commissions)
5. WHEN viewing the fundi table, THE System SHALL display each fundi's pending commission amount
6. WHEN viewing the fundi table, THE System SHALL allow filtering by subscription status (trial, active, inactive)
7. WHEN viewing the fundi table, THE System SHALL allow sorting by total sales, profit, or commission in ascending or descending order
8. WHEN Andrew clicks on a fundi row, THE System SHALL display a detailed breakdown modal showing that fundi's subscription period, payment history, commission breakdown, and recent transactions
9. IF a fundi has expired their trial period and not subscribed, THE System SHALL highlight that fundi's row with a warning indicator
10. THE System SHALL display a "View Storefront" option for each fundi to preview their public shop

---

### Requirement 3: Admin Dashboard - Commission Management and Tracking

**User Story:** As Andrew, I want to track all platform commissions and manage payment collection, so that I can ensure accurate revenue tracking and collection.

#### Acceptance Criteria

1. WHEN Andrew accesses the commission tracking view, THE System SHALL display all commissions with status, amount, sale date, and payment status
2. WHEN viewing commissions, THE System SHALL calculate total pending commissions across all fundis (sum of commission amounts where status = 'pending')
3. WHEN viewing commissions, THE System SHALL calculate total paid commissions (sum of commission amounts where status = 'paid')
4. WHEN viewing commissions, THE System SHALL allow filtering by commission status (pending, paid)
5. WHEN viewing commissions, THE System SHALL allow filtering by date range
6. WHEN viewing commissions, THE System SHALL display the M-Pesa payment code for paid commissions (if available)
7. WHEN viewing a commission, THE System SHALL show which fundi and which sale generated the commission
8. WHEN a sale is recorded, THE System SHALL automatically create a corresponding commission record with the 2.5% amount and pending status
9. THE System SHALL prevent manual modification of commission rates (always 2.5% platform fee)
10. WHEN Andrew records a commission payment, THE System SHALL update the commission status to 'paid' and record the payment date and M-Pesa code

---

### Requirement 4: Fundi Dashboard - Job Management and Tracking

**User Story:** As a fundi, I want to manage and track all my jobs from quote to completion, so that I can stay organized and track profitability per job.

#### Acceptance Criteria

1. WHEN a fundi accesses their dashboard, THE System SHALL display all their jobs grouped by status: pending, in_progress, completed, and cancelled
2. WHEN viewing jobs, THE System SHALL show for each job: title, customer name, quote amount, status, start date, and delivery date
3. WHEN viewing a job, THE System SHALL display all associated costs (materials, labour, transport) with quantities, unit prices, and totals
4. WHEN viewing a job, THE System SHALL calculate and display job gross profit (quote_amount - sum of job_costs)
5. WHEN viewing a job, THE System SHALL calculate and display job net profit after platform commission (gross_profit - 2.5% commission)
6. WHEN a fundi creates a new job, THE System SHALL allow setting: title, customer, quote amount, delivery location, delivery cost, and estimated dates
7. WHEN a fundi updates job status, THE System SHALL record the status change with timestamp
8. WHEN a fundi completes a job and records a sale, THE System SHALL automatically create cost line items linked to that job
9. WHEN viewing job history, THE System SHALL allow filtering by status or date range
10. WHEN viewing job history, THE System SHALL allow sorting by quote amount, profit, or date

---

### Requirement 5: Fundi Dashboard - Inventory and Product Management

**User Story:** As a fundi, I want to maintain an inventory of materials and products, so that I can track costs and make informed pricing decisions.

#### Acceptance Criteria

1. WHEN a fundi accesses the inventory section, THE System SHALL display all products with name, category, description, unit cost, and availability status
2. WHEN a fundi adds a new product, THE System SHALL capture: product name, category, description, cost price, selling price, quantity available, and photo
3. WHEN a fundi updates product price, THE System SHALL record the change with timestamp
4. WHEN a fundi marks a product as unavailable, THE System SHALL prevent it from appearing on their storefront
5. WHEN viewing inventory, THE System SHALL display total inventory value (sum of cost_price × quantity for all products)
6. WHEN a product is used in a job, THE System SHALL automatically deduct from inventory quantity
7. WHEN viewing inventory, THE System SHALL allow filtering by category or availability status
8. WHEN viewing inventory, THE System SHALL allow sorting by cost, selling price, or quantity available
9. IF inventory quantity falls below a threshold (5 units), THE System SHALL display a low-stock warning
10. WHEN a fundi records an inventory deduction, THE System SHALL log it with timestamp and associated job

---

### Requirement 6: Fundi Dashboard - Sales and Revenue Tracking

**User Story:** As a fundi, I want to see all my sales with detailed profit calculations, so that I can understand my revenue and profitability trends.

#### Acceptance Criteria

1. WHEN a fundi accesses the sales view, THE System SHALL display all completed sales with date, customer, amount, and profit
2. WHEN viewing sales, THE System SHALL show for each sale: item name, quantity, sale amount, total costs, gross profit, and discount (if any)
3. WHEN viewing a sale, THE System SHALL calculate and display the platform commission (2.5% of sale_amount)
4. WHEN viewing a sale, THE System SHALL calculate and display net profit (gross_profit - commission)
5. WHEN a fundi records a sale, THE System SHALL automatically link it to a job if specified
6. WHEN recording a sale, THE System SHALL allow specifying: item name, quantity, sale amount, costs incurred, discount, and payment method (cash or M-Pesa)
7. WHEN a sale is recorded via M-Pesa, THE System SHALL capture and store the M-Pesa code for audit trail
8. WHEN viewing sales history, THE System SHALL allow filtering by date range, payment method, or customer
9. WHEN viewing sales history, THE System SHALL allow sorting by sale amount, profit, or date
10. WHEN a fundi views a specific sale, THE System SHALL display breakdown of what they owe the platform (commission amount)

---

### Requirement 7: Fundi Dashboard - Expense Tracking and Cost Breakdown

**User Story:** As a fundi, I want to track all my business expenses and see a detailed breakdown, so that I can understand my true profitability.

#### Acceptance Criteria

1. WHEN a fundi accesses the expense section, THE System SHALL display all expenses categorized by type: materials, labour, transport, rent, utilities, equipment, and other
2. WHEN viewing expenses, THE System SHALL show for each expense: type, description, amount, and date recorded
3. WHEN a fundi adds an expense, THE System SHALL capture: expense type, description, amount, and date
4. WHEN viewing expenses, THE System SHALL calculate total monthly expenses
5. WHEN viewing expenses, THE System SHALL calculate total expenses year-to-date
6. WHEN viewing expenses, THE System SHALL calculate total expenses for a custom date range
7. WHEN viewing expenses, THE System SHALL display breakdown of expenses by type (pie chart or table)
8. WHEN a fundi views their financials, THE System SHALL show monthly profit as (total_sales - total_expenses - commissions)
9. WHEN viewing expenses, THE System SHALL allow filtering by date range or expense type
10. WHEN viewing expenses, THE System SHALL allow sorting by amount or date

---

### Requirement 8: Fundi Dashboard - Commission Tracking and Payment Management

**User Story:** As a fundi, I want to see exactly how much commission I owe the platform and track my payment status, so that I can manage my financial obligations.

#### Acceptance Criteria

1. WHEN a fundi accesses the commission tracking view, THE System SHALL display total pending commission (sum of commission amounts with status = 'pending' for that fundi)
2. WHEN viewing commissions, THE System SHALL display total paid commissions (sum of commission amounts with status = 'paid' for that fundi)
3. WHEN viewing commissions, THE System SHALL show detailed list of all commissions with: sale date, sale amount, commission amount (2.5%), and payment status
4. WHEN viewing commission history, THE System SHALL allow filtering by payment status (pending, paid)
5. WHEN viewing commission history, THE System SHALL allow filtering by date range
6. WHEN a sale is recorded, THE System SHALL automatically calculate and display the commission amount (2.5% of sale amount)
7. WHEN a fundi views their dashboard, THE System SHALL prominently display the current unpaid commission balance
8. WHEN a fundi pays commission via M-Pesa, THE System SHALL record the payment date, M-Pesa code, and update commission status to 'paid'
9. WHEN commission is recorded as paid, THE System SHALL send SMS notification to the fundi confirming payment receipt
10. THE System SHALL prevent fundis from modifying or deleting commission records

---

### Requirement 9: Fundi Dashboard - Financial Reports and Analytics

**User Story:** As a fundi, I want to see comprehensive financial reports and trends, so that I can make data-driven business decisions.

#### Acceptance Criteria

1. WHEN a fundi accesses the reports section, THE System SHALL display a monthly revenue chart showing sales trend for the last 12 months
2. WHEN viewing reports, THE System SHALL display a monthly profit chart showing profit trend for the last 12 months (accounting for costs and commission)
3. WHEN viewing reports, THE System SHALL display a category breakdown showing sales by job category or product type
4. WHEN viewing reports, THE System SHALL display top customers by total sales
5. WHEN viewing reports, THE System SHALL display average job value (total_sales / number_of_completed_jobs)
6. WHEN viewing reports, THE System SHALL display average profit margin percentage (total_profit / total_sales × 100)
7. WHEN viewing reports, THE System SHALL allow exporting data to CSV format
8. WHEN viewing reports, THE System SHALL allow selecting custom date ranges for all metrics
9. WHEN a report is generated, THE System SHALL include: total sales, total costs, gross profit, commissions paid, and net profit
10. WHEN viewing reports, THE System SHALL provide year-to-date summary vs current month comparison

---

### Requirement 10: Storefront - Public Shop Display and Product Browsing

**User Story:** As a customer, I want to browse a fundi's products and services publicly, so that I can see what they offer and their pricing.

#### Acceptance Criteria

1. WHEN a customer accesses a storefront via the fundi's slug URL, THE System SHALL display the fundi's business name, category, location, and profile photo
2. WHEN viewing a storefront, THE System SHALL display all products marked as public and available with: name, photo, description, category, and price
3. WHEN viewing a storefront, THE System SHALL group products by category for easy browsing
4. WHEN viewing a storefront, THE System SHALL display search functionality to find products by name or category
5. WHEN viewing a storefront, THE System SHALL allow filtering by price range, category, or availability
6. WHEN a product is clicked, THE System SHALL display full product details including: description, price, availability, and seller contact information
7. IF a product is marked as unavailable, THE System SHALL display it as "Out of Stock" but still visible in browse view
8. WHEN viewing a storefront, THE System SHALL display a "Contact Fundi" button on each product for inquiries
9. WHEN a customer clicks a product photo, THE System SHALL open a larger image view
10. THE System SHALL ensure storefront loads quickly (under 3 seconds) on 3G mobile networks in Kenya

---

### Requirement 11: Storefront - Product Inquiry and Booking System

**User Story:** As a customer, I want to contact a fundi about their services or make a booking, so that I can arrange purchases or service delivery.

#### Acceptance Criteria

1. WHEN a customer clicks "Inquire About" or "Book" on a product, THE System SHALL display an inquiry form
2. WHEN filling the inquiry form, THE System SHALL require: customer name, phone number, and message
3. WHEN filling the inquiry form, THE System SHALL optionally allow: email address and delivery date preference
4. WHEN a customer submits an inquiry, THE System SHALL store it in the inquiries table with status = 'new'
5. WHEN an inquiry is submitted, THE System SHALL send SMS notification to the fundi with customer details
6. WHEN an inquiry is submitted, THE System SHALL display confirmation message to the customer with estimated response time
7. WHEN a fundi receives an inquiry, THE System SHALL display it in their dashboard inquiry queue
8. WHEN a fundi views an inquiry, THE System SHALL display customer details and allow responding via SMS or marking as resolved
9. WHEN viewing inquiries, THE System SHALL allow filtering by status (new, responded, resolved)
10. WHEN an inquiry is marked as resolved, THE System SHALL update the status and record the resolution date

---

### Requirement 12: Storefront - Public Profile and Business Information

**User Story:** As a customer, I want to see the fundi's business information and track record, so that I can make informed purchasing decisions.

#### Acceptance Criteria

1. WHEN viewing a storefront, THE System SHALL display the fundi's business name, category, location (town and county), and business description
2. WHEN viewing a storefront, THE System SHALL display the fundi's profile photo
3. WHEN viewing a storefront, THE System SHALL display business contact information: phone number and email (if available)
4. WHEN viewing a storefront, THE System SHALL display business hours or availability status
5. IF a fundi has completed jobs, THE System SHALL display an average rating or customer satisfaction metric (if review feature exists)
6. WHEN viewing a storefront, THE System SHALL display the date the business was created/joined the platform
7. WHEN viewing a storefront, THE System SHALL display a map with business location (if enabled)
8. WHEN viewing a storefront, THE System SHALL provide share buttons to share on social media or via WhatsApp
9. THE System SHALL ensure all sensitive fundi information (email, full address) is hidden on public storefront unless business owner explicitly enables sharing
10. WHEN a customer uses the storefront, THE System SHALL track page view analytics without storing personal data

---

### Requirement 13: Role-Based Access Control

**User Story:** As the System, I want to enforce role-based access control, so that only authorized users can access their respective dashboards and data.

#### Acceptance Criteria

1. WHEN a user attempts to access the Admin Dashboard, THE System SHALL verify the user role is 'admin'
2. IF the user role is not 'admin', THE System SHALL deny access and redirect to the login page
3. WHEN a fundi attempts to access their dashboard, THE System SHALL verify they are authenticated and display only their own business data
4. IF a fundi tries to access another fundi's data, THE System SHALL deny access
5. WHEN a user accesses the storefront, THE System SHALL not require authentication (public access)
6. WHEN a user is not authenticated and tries to access /fundi/dashboard or /admin/dashboard, THE System SHALL redirect to /login
7. WHEN a user logs out, THE System SHALL clear their authentication token from localStorage
8. WHEN an authenticated user's token expires, THE System SHALL redirect to login and require re-authentication
9. THE System SHALL use Bearer tokens (JWT format) for authentication verification
10. THE System SHALL validate the JWT token signature against the JWT_SECRET environment variable

---

### Requirement 14: Responsive Design for Mobile Users

**User Story:** As a fundi in Kenya accessing via mobile, I want the dashboard to be fully usable on small screens, so that I can manage my business on the go.

#### Acceptance Criteria

1. THE System SHALL display all dashboards with responsive layout adapting to screen sizes: 320px (mobile), 768px (tablet), 1024px (desktop)
2. WHEN viewing on mobile, THE System SHALL collapse multi-column layouts into single column (mobile-first design)
3. WHEN viewing on mobile, THE System SHALL convert the sidebar navigation to a hamburger menu
4. WHEN viewing on mobile, THE System SHALL ensure all tables are horizontally scrollable or converted to card layout
5. WHEN viewing on mobile, THE System SHALL ensure tap targets (buttons, links) are minimum 44×44 pixels
6. WHEN viewing on mobile, THE System SHALL load dashboard in under 2 seconds on 3G connection
7. WHEN viewing on mobile, THE System SHALL optimize images to reduce data usage for low-bandwidth users
8. WHEN viewing tables on mobile, THE System SHALL display as collapsible cards showing key information
9. WHEN filling forms on mobile, THE System SHALL display inputs at appropriate size and spacing for touch interaction
10. WHEN viewing on mobile, THE System SHALL maintain usability of all core features (no features hidden on mobile, only reorganized)

---

### Requirement 15: Real-Time Data Updates and Synchronization

**User Story:** As a user, I want data to update in real-time when changes occur, so that I always see current information.

#### Acceptance Criteria

1. WHEN a sale is recorded, THE System SHALL update the sales revenue and profit metrics within 5 seconds on all connected fundi dashboards
2. WHEN a commission is paid, THE System SHALL update the pending commission total within 5 seconds on the admin dashboard
3. WHEN an inquiry is submitted via storefront, THE System SHALL notify the fundi in real-time via SMS and update dashboard within 30 seconds
4. WHEN a fundi updates job status, THE System SHALL refresh the active jobs count across all views within 5 seconds
5. WHEN a fundi adds an expense, THE System SHALL update the expense total and profit calculations within 5 seconds
6. WHEN a product quantity is updated, THE System SHALL update inventory totals within 5 seconds
7. THE System SHALL poll the API every 30 seconds for updated metrics when user is viewing a dashboard
8. IF a network connection is lost, THE System SHALL display an offline indicator and queue updates for sync when connection returns
9. WHEN connection returns, THE System SHALL automatically fetch latest data and update all metrics
10. THE System SHALL not perform updates more frequently than every 5 seconds per metric to avoid excessive API calls

---

### Requirement 16: Data Persistence and Database Integration

**User Story:** As the System, I want to store and retrieve all business data reliably, so that data is never lost and remains accessible.

#### Acceptance Criteria

1. WHEN data is submitted (jobs, sales, expenses, inquiries), THE System SHALL persist it to the D1 database before confirming to the user
2. WHEN a user refreshes the page, THE System SHALL retrieve and display the latest data from the database
3. WHEN a fundi logs in on a different device, THE System SHALL display the same data as their previous session
4. WHEN a user navigates away and returns to a dashboard, THE System SHALL display all updates that occurred during their absence
5. WHEN the database has a failed write operation, THE System SHALL retry the operation up to 3 times before notifying the user
6. IF a write operation fails after retries, THE System SHALL display an error message and allow the user to retry
7. WHEN querying the database, THE System SHALL return data sorted by most recent first (descending order by created_at or sale_date)
8. WHEN filtering large datasets, THE System SHALL implement pagination or lazy loading to prevent slow performance
9. THE System SHALL maintain referential integrity (e.g., deleting a job also deletes associated job_costs)
10. WHEN generating reports, THE System SHALL query aggregated data from the database to ensure accuracy

---

### Requirement 17: Performance Optimization and Caching

**User Story:** As a user, I want dashboards to load quickly and respond smoothly, so that I have a good experience and stay productive.

#### Acceptance Criteria

1. WHEN a dashboard first loads, THE System SHALL display basic structure within 1 second
2. WHEN a dashboard loads, THE System SHALL fetch and display metrics within 2 seconds
3. WHEN loading tables or lists, THE System SHALL display first 10 items within 2 seconds, then lazy-load remaining items
4. WHEN sorting a table, THE System SHALL update the display within 500ms
5. WHEN filtering a table, THE System SHALL update the display within 1 second
6. THE System SHALL cache fundi profile data for 5 minutes to reduce API calls
7. THE System SHALL cache storefront data for 10 minutes to reduce database load
8. WHEN user navigates between tabs, THE System SHALL quickly switch views (under 500ms) by caching rendered components
9. THE System SHALL minimize network requests by batching multiple data fetches into single API call where possible
10. WHEN a dashboard is idle for 5 minutes, THE System SHALL reduce update frequency from 30 seconds to 2 minutes to save bandwidth

---

### Requirement 18: Error Handling and User Feedback

**User Story:** As a user, I want clear error messages when something goes wrong, so that I understand what happened and how to fix it.

#### Acceptance Criteria

1. WHEN a database query fails, THE System SHALL display user-friendly error message: "Unable to load data. Please refresh and try again."
2. WHEN a form submission fails, THE System SHALL display specific error (e.g., "Phone number already exists")
3. WHEN a network error occurs, THE System SHALL display message: "Connection lost. Check your internet and try again."
4. WHEN a user attempts unauthorized access, THE System SHALL display: "Access denied. You don't have permission to view this."
5. WHEN an API endpoint is unavailable, THE System SHALL display: "Service temporarily unavailable. Please try again in a moment."
6. WHEN invalid data is submitted in a form, THE System SHALL highlight the problematic field and display specific error message
7. WHEN a user submits a large file (>10MB) for upload, THE System SHALL prevent upload and display: "File too large. Maximum size is 10MB."
8. WHEN a user performs an action successfully, THE System SHALL display a confirmation message (toast or snackbar)
9. WHEN a database transaction fails mid-operation, THE System SHALL rollback changes and display error message
10. WHEN an error occurs on the Worker (server), THE System SHALL log error details for debugging and display generic user message

---

### Requirement 19: Security and Data Protection

**User Story:** As a user, I want my data to be secure and protected, so that my business information and customer data is safe.

#### Acceptance Criteria

1. WHEN a user authenticates, THE System SHALL only transmit passwords over HTTPS (secure connection)
2. WHEN a user logs in, THE System SHALL hash passwords using SHA-256 before storing in database
3. WHEN a user is authenticated, THE System SHALL issue a JWT token valid for 24 hours
4. WHEN a JWT token has expired, THE System SHALL require re-authentication
5. WHEN an API request includes a Bearer token, THE System SHALL verify token signature and expiration
6. WHEN a fundi views their data, THE System SHALL not expose other fundis' data in API responses
7. WHEN viewing storefront, THE System SHALL not expose database IDs or sensitive internal data
8. THE System SHALL sanitize all user inputs to prevent SQL injection attacks
9. THE System SHALL implement rate limiting on login endpoint (max 5 attempts per minute per IP)
10. WHEN storing sensitive data (M-Pesa codes, phone numbers), THE System SHALL ensure it's only visible to authorized users

---

### Requirement 20: SMS Notifications and Communication

**User Story:** As a fundi or admin, I want to receive SMS notifications for important events, so that I can stay informed without checking the dashboard constantly.

#### Acceptance Criteria

1. WHEN an inquiry is submitted via storefront, THE System SHALL send SMS notification to the fundi with: customer name, message preview, and phone number
2. WHEN commission payment is recorded, THE System SHALL send SMS confirmation to the fundi: "KES [amount] commission marked as paid. Thank you!"
3. WHEN a new sale is recorded, THE System SHALL send SMS notification to the fundi with sale amount (optional feature, if enabled by fundi)
4. WHEN a job changes status to 'completed', THE System SHALL send SMS notification to the fundi (optional, if enabled)
5. WHEN a customer books or inquires via storefront, THE System SHALL include a link to view the inquiry in the fundi's dashboard
6. THE System SHALL use Africa's Talking API (configured in wrangler.toml) to send SMS messages
7. WHEN SMS sending fails, THE System SHALL log the failure and retry up to 3 times
8. IF SMS retry fails, THE System SHALL store the message in database for manual sending or retry later
9. WHEN admin records payment from a fundi, THE System SHALL send SMS to fundi confirming receipt
10. THE System SHALL include unsubscribe option in all SMS communications (if legally required in Kenya)

---

## Acceptance Criteria Summary Table

| Requirement | Feature | Test Type | Priority |
|-------------|---------|-----------|----------|
| 1 | Admin Dashboard Metrics | Integration | High |
| 2 | Admin Fundi Management | Integration | High |
| 3 | Commission Tracking | Integration | High |
| 4 | Job Management | Integration | High |
| 5 | Inventory Management | Integration | Medium |
| 6 | Sales Tracking | Integration | High |
| 7 | Expense Tracking | Integration | Medium |
| 8 | Commission Payment | Integration | High |
| 9 | Financial Reports | Integration | Medium |
| 10 | Storefront Display | Integration | High |
| 11 | Inquiry System | Integration | High |
| 12 | Public Profile | Integration | Medium |
| 13 | Access Control | Unit/Integration | High |
| 14 | Mobile Responsiveness | Integration | High |
| 15 | Real-Time Updates | Integration | Medium |
| 16 | Data Persistence | Integration | High |
| 17 | Performance | Integration | Medium |
| 18 | Error Handling | Integration | Medium |
| 19 | Security | Integration | High |
| 20 | SMS Notifications | Integration | High |

---

## Document Version

**Version:** 1.0  
**Last Updated:** 2025-01-01  
**Status:** Initial Draft
