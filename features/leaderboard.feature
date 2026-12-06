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
