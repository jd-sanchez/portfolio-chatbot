"""Per-visitor request limits, so one person can't use up the Groq allowance."""

from time import monotonic

from fastapi import HTTPException, Request

MINUTE_SECONDS = 60
DAY_SECONDS = 24 * 60 * 60
MAX_PER_MINUTE = 10
MAX_PER_DAY = 30

# ponytail: kept in memory, so counts reset on deploy and aren't shared between
# workers. Move to Redis if the backend ever runs more than one process.
request_times: dict[str, list[float]] = {}


def visitor_address(request: Request) -> str:
    # Behind Railway or nginx the direct connection is the proxy, not the visitor.
    return request.headers.get("x-real-ip") or (request.client.host if request.client else "unknown")


async def limit_requests(request: Request) -> None:
    """Reject the request with a 429 when its visitor has asked too much."""
    now = monotonic()
    for address, times in list(request_times.items()):
        if now - times[-1] >= DAY_SECONDS:
            del request_times[address]

    address = visitor_address(request)
    recent = [time for time in request_times.get(address, []) if now - time < DAY_SECONDS]

    if len(recent) >= MAX_PER_DAY:
        raise HTTPException(429, "You've reached the daily question limit. Please come back tomorrow.")
    if sum(now - time < MINUTE_SECONDS for time in recent) >= MAX_PER_MINUTE:
        raise HTTPException(429, "That's a lot of questions at once. Please wait a minute and try again.")

    request_times[address] = [*recent, now]
