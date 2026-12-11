---
title: Anomaly Detection for Conveyor Systems
org: BMW Group, Regensburg plant
period: 08/2024 – 03/2025
summary: Adaptive, device-specific thresholds and alerting on live sensor data from connected conveyor systems to catch faults early and minimise downtime.
tags: [Splunk SPL, anomaly detection, dashboards, alerting]
filter: time series
metric: 8 months
featured: true
order: 1
---

## Context

Eight-month internship in the Predictive Maintenance team (control, connection technology and maintenance digitalisation) at BMW Group's Regensburg plant.

## Problem

Conveyor systems stream operating data such as active current and barcode quality. Static limit values do not fit every device, so emerging faults were either missed or buried in false alarms. The goal was to detect anomalies early enough to prevent unplanned downtime.

## Approach

- Analysed and visualised active-current and barcode-quality data across systems to identify trends and potential anomalies.
- Replaced static limits with a rolling trend per device, plus manual fine-tuning through delta values from lookup tables, so thresholds adapt to each use case.
- Wrote data-processing scripts in Splunk's Search Processing Language (SPL) to compute device-specific thresholds directly on production data.
- Built interactive dashboards for reviewing potential alarms and contributed to the team's anomaly-score alerting project.

## Outcome

A monitoring setup with dashboards and automated alerts that surfaces deviations early and supports fast, data-driven decisions in maintenance. Technical documentation and roadmaps were handed over to the team.

## Stack

Splunk (SPL), statistical analysis, data visualisation, Microsoft Azure.
