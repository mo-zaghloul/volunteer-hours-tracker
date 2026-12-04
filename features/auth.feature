Feature: Accounts and role-based access
  As a user of the Volunteer Hours Tracker
  I want to register, log in and be limited to what my role allows
  So that nobody can act on my behalf

  Scenario: A new student registers
    When I register as "Sara Ahmed" with email "sara@example.com", password "password123" and role "STUDENT"
    Then the account is created
    And the stored password is hashed

  Scenario: Registering with an email that is already in use
    Given "sara@example.com" is registered as "STUDENT"
    When I register as "Sara Again" with email "SARA@example.com", password "password123" and role "STUDENT"
    Then I see the message "Email already registered"

  Scenario: Registering with an invalid role
    When I register as "Sara Ahmed" with email "sara@example.com", password "password123" and role "ADMIN"
    Then registration fails with the validation error "Role must be STUDENT, NGO or COORDINATOR"

  Scenario: Logging in with correct credentials
    Given "sara@example.com" is registered as "STUDENT"
    When I log in with email "sara@example.com" and password "password123"
    Then I receive a token

  Scenario Outline: Logging in with wrong credentials
    Given "sara@example.com" is registered as "STUDENT"
    When I log in with email "<email>" and password "<password>"
    Then I see the message "Invalid email or password"
    And I receive no token

    Examples:
      | email             | password       |
      | sara@example.com  | wrong-password |
      | nobody@example.com | password123   |

  Scenario: Calling a protected endpoint without a token
    When I call an NGO-only endpoint without a token
    Then the response status is 401

  Scenario Outline: Calling an NGO-only endpoint with each role
    Given "<email>" is registered as "<role>"
    When I call an NGO-only endpoint as "<email>"
    Then the response status is <status>

    Examples:
      | email           | role        | status |
      | sara@example.com | STUDENT     | 403    |
      | dean@example.com | COORDINATOR | 403    |
      | help@example.com | NGO         | 200    |
