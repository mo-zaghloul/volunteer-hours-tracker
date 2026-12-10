Feature: Apply to opportunities and decide applications
  VHT-25 (apply), VHT-27 (accept), VHT-28 (reject), VHT-29 (my applications)

  Scenario Outline: A student applies to an opportunity
    Given the opportunity of NGO "Green Cairo" has <places> places and <accepted> accepted volunteers
    And the student "Sara Ali" has <existing> application for it
    When the student "Sara Ali" sends an application
    Then the application request is answered with <http> and "<result>"

    Examples:
      | places | accepted | existing | http | result              |
      | 5      | 2        | no       | 201  | APPLIED             |
      | 5      | 2        | an       | 409  | You already applied |
      | 2      | 2        | no       | 409  | No places left      |

  Scenario Outline: An NGO decides an application
    Given the opportunity of NGO "Green Cairo" has <places> places and <accepted> accepted volunteers
    And the student "Sara Ali" has an application with status <status>
    When the NGO "<ngo>" decides <decision> for that application
    Then the application request is answered with <http> and "<result>"

    Examples:
      | places | accepted | status   | ngo         | decision | http | result                              |
      | 5      | 2        | APPLIED  | Green Cairo | ACCEPTED | 200  | ACCEPTED                            |
      | 2      | 2        | APPLIED  | Green Cairo | ACCEPTED | 409  | No places left                      |
      | 5      | 2        | ACCEPTED | Green Cairo | ACCEPTED | 409  | This application was already decided |
      | 5      | 2        | APPLIED  | Other Ngo   | ACCEPTED | 403  | You do not own this opportunity     |
      | 5      | 2        | APPLIED  | Green Cairo | REJECTED | 200  | REJECTED                            |
      | 2      | 2        | APPLIED  | Green Cairo | REJECTED | 200  | REJECTED                            |
      | 5      | 2        | REJECTED | Green Cairo | ACCEPTED | 409  | This application was already decided |
      | 5      | 2        | APPLIED  | Other Ngo   | REJECTED | 403  | You do not own this opportunity     |

  Scenario: A student without applications sees an empty list
    Given the opportunity of NGO "Green Cairo" has 5 places and 0 accepted volunteers
    When the student "Sara Ali" opens their applications
    Then the list of applications has 0 entries

  Scenario Outline: A student browses upcoming opportunities to apply to
    Given the opportunity of NGO "Green Cairo" has <places> places and <accepted> accepted volunteers
    And the opportunity takes place on "2026-12-20"
    And the student "Sara Ali" has <existing> application for it
    When the student "Sara Ali" opens the open opportunities
    Then the student sees 1 opportunity with <left> places left and status "<status>"

    Examples:
      | places | accepted | existing | left | status  |
      | 5      | 2        | no       | 3    | none    |
      | 2      | 2        | an       | 0    | APPLIED |

  Scenario: A past opportunity is not listed for students
    Given the opportunity of NGO "Green Cairo" has 5 places and 0 accepted volunteers
    And the opportunity takes place on "2026-12-01"
    When the student "Sara Ali" opens the open opportunities
    Then the student sees 0 opportunities
