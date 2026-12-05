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
