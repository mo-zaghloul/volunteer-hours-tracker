Feature: NGO posts an opportunity
  As an NGO
  I want to post an opportunity with title, description, date and places
  So that students can find it

  Background:
    Given I am logged in as an NGO

  Scenario: A valid opportunity is saved and appears in my list
    When I post an opportunity titled "Beach clean-up" with 20 places on "2026-12-20"
    Then the opportunity is saved
    And "Beach clean-up" appears in my opportunities list

  Scenario Outline: An invalid opportunity is rejected and nothing is saved
    When I post an opportunity titled "<title>" with <places> places on "2026-12-20"
    Then I see the validation error "<message>"
    And nothing is saved

    Examples:
      | title          | places | message                   |
      |                | 10     | Title is required         |
      | Beach clean-up | 0      | Places must be at least 1 |
      | Beach clean-up | -3     | Places must be at least 1 |