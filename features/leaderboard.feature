@leaderboard
Feature: Faculty leaderboard
  As a student
  I want a leaderboard of verified hours for my faculty
  So that I feel motivated to volunteer more

  Scenario Outline: Equal hours share a rank (LEAD-1)
    Given the faculty "Engineering" has students with confirmed hours <hours>
    When a student of "Engineering" opens the leaderboard
    Then the ranks shown are <ranks>

    Examples:
      | hours         | ranks      |
      | 24, 16, 8     | 1, 2, 3    |
      | 24, 16, 16, 8 | 1, 2, 2, 4 |
      | 8, 8, 8       | 1, 1, 1    |

  Scenario: A student outside the top 10 sees their own rank (LEAD-2)
    Given the faculty "Engineering" has students with confirmed hours 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7
    And I am a student of "Engineering" with 6 confirmed hours
    When I open the leaderboard
    Then I see the top 10 and "Your rank: 14, 6 hours"

  Scenario: An opted-out student is hidden and the ranks close the gap (LEAD-3)
    Given the faculty "Engineering" has students with confirmed hours 20, 10
    And I am a student of "Engineering" with 15 confirmed hours
    And I opt out of the leaderboard
    When a student of "Engineering" opens the leaderboard
    Then the ranks shown are 1, 2
    And I am not on the leaderboard

  Scenario: A coordinator views any faculty, a student only their own (LEAD-4)
    Given the faculty "Business" has students with confirmed hours 9, 4
    When a coordinator opens the leaderboard of "Business"
    Then the ranks shown are 1, 2
    And a student of "Engineering" is refused the leaderboard of "Business"
