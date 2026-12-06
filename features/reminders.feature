@reminders
Feature: Activity reminders
  As a student accepted for an activity
  I want a reminder in the app before it starts
  So that I do not forget to show up

  Scenario Outline: A reminder shows only inside the reminder window (REM-1)
    Given I am accepted for an activity that starts in <hours> hours
    When I open the app
    Then I see <count> reminders

    Examples:
      | hours | count |
      | 22    | 1     |
      | 24    | 1     |
      | 72    | 0     |
      | -1    | 0     |

  Scenario: No reminder for an application that was not accepted (REM-1)
    Given my application for an activity that starts in 2 hours is "APPLIED"
    When I open the app
    Then I see 0 reminders
