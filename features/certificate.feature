@certificate
Feature: Verified-hours certificate
  As a student with verified hours
  I want a certificate that summarises them
  So that I have proof of my volunteering to show

  Scenario: The certificate counts only confirmed hours (CERT-1)
    Given a student "Sara Ali" of faculty "Engineering"
    And the student has 6 confirmed hours at activity 10
    And the student has 4 confirmed hours at activity 11
    And the student has 6 pending hours at activity 12
    When the student opens My certificate
    Then the certificate shows a total of 10 hours
    And the certificate lists 2 activities

  Scenario: A student without verified hours gets no certificate yet (CERT-1)
    Given a student "Sara Ali" of faculty "Engineering"
    When the student opens My certificate
    Then the certificate shows a total of 0 hours
    And the certificate lists 0 activities

  Scenario: The printed certificate shows the day it was issued (CERT-2)
    Given a student "Sara Ali" of faculty "Engineering"
    And the student has 4 confirmed hours at activity 10
    And today is "2026-12-06" in Cairo
    When the student opens My certificate
    Then the certificate is issued on "2026-12-06"

  Scenario: An old certificate code still shows the hours on its issue date (CERT-3)
    Given a student "Sara Ali" of faculty "Engineering"
    And the student has 6 confirmed hours at activity 10
    And the student issues a certificate
    And the student has 8 confirmed hours at activity 11
    When an employer checks the certificate code without signing in
    Then the employer sees "Sara Ali" with 6 verified hours

  Scenario: An unknown certificate code is not found (CERT-3)
    When an employer checks the code "VHT-NOPE-NOPE" without signing in
    Then the employer sees "Certificate not found"
