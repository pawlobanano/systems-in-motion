# Each server has its own health check timer

The load balancer sends one health check at a time. Each server keeps its own timer (`checkDue` in `web/traffic.js`) and gets one health check every `MODEL.checkEvery` (1.2 s). The constructor of `Traffic` spreads the first checks across the interval (`0.4 + i * checkEvery / n`). When `adopt()` adds a lab server, `slot()` puts its first check in the middle of the widest gap between the other check times.

The sources decide this (ADR 0016). The AWS documentation counts the interval for one target. HAProxy spreads the starts of the checks across the interval by default. NGINX Plus and Envoy have settings for the same purpose. No source describes checks that leave together.

## Considered options

- All servers checked at the same moment: rejected. No source describes it, and the interval is counted for each server.
- One timer with a turn counter (`checkTurn % n`): rejected. After a change of the server count, one server waited 2.5 s and another got two checks 0.4 s apart. The time until a broken server became unhealthy then left its range.

## Consequences

- `slot()` and the timer of each server look like more code than one timer needs. Keep them: they hold the rhythm when the lab adds or removes a server.
- The lesson text does not say that every load balancer spreads its health checks. Of the sources, only HAProxy does it by default.
- 1.2 s is a model value under the "Simplified model" note. The AWS default is 30 s.
- `test/traffic.test.mjs` checks that each server gets one check in each interval and that no two checks leave together, also after `adopt()`.
