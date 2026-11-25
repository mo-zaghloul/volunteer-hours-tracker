Feature: API health check
  As a developer
  I want to know the API is up
  So that I can trust the environment

  Scenario: Health endpoint reports ok
    Given the API is running
    When I request the health endpoint
    Then the status is "ok"