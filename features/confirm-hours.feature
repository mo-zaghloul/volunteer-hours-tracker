Feature: Confirm volunteer hours
  As an NGO
  I want to confirm the hours volunteers worked, within the rules
  So that students get a record that employers can trust

  Scenario: The NGO sees only its accepted volunteers with their confirmed hours (VHT-13)
    Given an NGO "Green Cairo" ran an opportunity yesterday
    And "Sara Ali" applied with status "ACCEPTED"
    And "Omar Hassan" applied with status "REJECTED"
    And "Sara Ali" has 4 confirmed hours that day
    When the NGO views its volunteers
    Then the volunteer list contains only "Sara Ali"
    And "Sara Ali" shows 4 confirmed hours and 4 hours remaining

  Scenario: The NGO sees how many hours a volunteer can still be given (VHT-17)
    Given an NGO "Green Cairo" ran an opportunity yesterday
    And "Sara Ali" applied with status "ACCEPTED"
    And "Sara Ali" has 6 confirmed hours that day
    When the NGO views its volunteers
    Then "Sara Ali" shows 6 confirmed hours and 2 hours remaining

  Scenario Outline: Hours are limited to 8 per student per day (VHT-14b, VHT-15)
    Given an NGO "Green Cairo" ran an opportunity yesterday
    And "Sara Ali" applied with status "ACCEPTED"
    And "Sara Ali" has <confirmed> confirmed hours that day
    When the NGO confirms "<new>" hours for "Sara Ali"
    Then the NGO sees "<result>"

    Examples:
      | confirmed | new  | result                          |
      | 6         | 3    | Daily limit of 8 hours exceeded |
      | 6         | 2    | Hours confirmed                 |
      | 0         | 8.5  | Daily limit of 8 hours exceeded |
      | 0         | 1.5  | Hours confirmed                 |
      | 0         | 0    | Hours must be greater than 0    |
      | 0         | -2   | Hours must be greater than 0    |
      | 0         | four | Hours must be a number          |

  Scenario Outline: Impossible confirmations are blocked (VHT-16)
    Given an NGO "Green Cairo" ran an opportunity <when>
    And "Sara Ali" applied with status "<status>"
    When the NGO confirms "4" hours for "Sara Ali" on "<day>"
    Then the NGO sees "<result>"

    Examples:
      | when      | status   | day        | result                                           |
      | tomorrow  | ACCEPTED | 2026-12-07 | Activity has not happened yet                    |
      | yesterday | APPLIED  | 2026-12-05 | Hours can only be confirmed for accepted volunteers |
      | yesterday | REJECTED | 2026-12-05 | Hours can only be confirmed for accepted volunteers |
      | yesterday | ACCEPTED | 2026-12-04 | Hours can only be confirmed for the date of the opportunity |
      | yesterday | ACCEPTED | 2026-12-05 | Hours confirmed                                  |

  Scenario: Only the NGO that ran the activity can confirm hours (VHT-18)
    Given an NGO "Green Cairo" ran an opportunity yesterday
    And "Sara Ali" applied with status "ACCEPTED"
    And another NGO "Helping Hands"
    When "Helping Hands" confirms "4" hours for "Sara Ali"
    Then the NGO sees "You can only manage the opportunities of your own NGO"
    And no hours are saved
