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

  Scenario Outline: The student chooses how early reminders show (REM-2)
    Given I set my reminder lead time to 2 hours
    And I am accepted for an activity that starts in <hours> hours
    When I open the app
    Then I see <count> reminders

    Examples:
      | hours | count |
      | 5     | 0     |
      | 1.98  | 1     |

  Scenario: A lead time outside the range is refused (REM-2)
    When I try to set my reminder lead time to 100 hours
    Then I see the settings error "Choose between 1 and 72 hours"
