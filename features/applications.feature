Feature: Apply to opportunities and decide applications
  VHT-25 (apply), VHT-11a (accept), VHT-11b (reject), VHT-12 (my applications)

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
