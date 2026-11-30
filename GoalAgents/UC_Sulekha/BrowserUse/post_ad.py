import argparse
import asyncio
import json
import os
from pathlib import Path

from browser_use import Agent, Browser, ChatAnthropic, ChatGoogle, ChatOpenAI
from dotenv import load_dotenv
from playwright.async_api import async_playwright

load_dotenv()

BASE_DIR = Path(__file__).parent
PROFILE_DIR = BASE_DIR / ".pw-profile"
AD_PATH = BASE_DIR / "ad.json"


def load_ad(ad_path: Path = AD_PATH) -> dict:
    if not ad_path.exists():
        raise FileNotFoundError(f"Missing {ad_path}")
    return json.loads(ad_path.read_text(encoding="utf-8"))


async def run_login() -> None:
    async with async_playwright() as p:
        launch_kwargs = {
            "user_data_dir": str(PROFILE_DIR),
            "headless": False,
        }
        try:
            context = await p.chromium.launch_persistent_context(**launch_kwargs, channel="chrome")
        except Exception:
            context = await p.chromium.launch_persistent_context(**launch_kwargs)
        try:
            page = context.pages[0] if context.pages else await context.new_page()
            await page.goto("https://us.sulekha.com/", wait_until="domcontentloaded")
            try:
                profile_link = page.get_by_role("link", name="Profile", exact=True)
                if await profile_link.is_visible(timeout=3000):
                    await profile_link.click()
                    print("Opened US Sign-In modal (Profile).")
            except Exception:
                pass
            print("Complete login (Password or OTP) in the Sign-In modal.")
            await asyncio.to_thread(
                input,
                "Press Enter here after login completes to save session to .pw-profile/...",
            )
        finally:
            await context.close()


def resolve_model(provider: str, cli_model: str | None) -> str | None:
    if cli_model:
        return cli_model
    provider_env = {
        "anthropic": "ANTHROPIC_MODEL",
        "mistral": "MISTRAL_MODEL",
        "openai": "OPENAI_MODEL",
        "google": "GOOGLE_MODEL",
    }.get(provider)
    if provider_env and os.getenv(provider_env):
        return os.getenv(provider_env)
    if os.getenv("LLM_PROVIDER") == provider and os.getenv("LLM_MODEL"):
        return os.getenv("LLM_MODEL")
    return None


def build_llm(provider: str, cli_model: str | None):
    model = resolve_model(provider, cli_model)

    if provider == "anthropic":
        if not os.getenv("ANTHROPIC_API_KEY"):
            raise RuntimeError("Missing ANTHROPIC_API_KEY in environment or .env")
        return ChatAnthropic(model=model or "claude-sonnet-4-5")

    if provider == "mistral":
        api_key = os.getenv("MISTRAL_API_KEY")
        if not api_key:
            raise RuntimeError("Missing MISTRAL_API_KEY in environment or .env")
        return ChatOpenAI(
            model=model or "mistral-large-latest",
            api_key=api_key,
            base_url="https://api.mistral.ai/v1",
        )

    if provider == "google":
        if not os.getenv("GEMINI_API_KEY") and not os.getenv("GOOGLE_API_KEY"):
            raise RuntimeError("Missing GEMINI_API_KEY (or GOOGLE_API_KEY) in environment or .env")
        return ChatGoogle(model=model or "gemini-2.5-flash")

    api_key = os.getenv("OPENAI_API_KEY") or os.getenv("GITHUB_TOKEN")
    if not api_key:
        raise RuntimeError("Missing OPENAI_API_KEY (or GITHUB_TOKEN for GitHub Models) in environment or .env")
    base_url = os.getenv("OPENAI_BASE_URL") or None
    return ChatOpenAI(
        model=model or "gpt-4o",
        api_key=api_key,
        base_url=base_url,
    )


async def run_post(browser: Browser, ad: dict, llm) -> None:
    contact = ad.get("contact", {})

    task = f"""
You are posting a Roommates ad on Sulekha US (https://us.sulekha.com/).
Follow these exact steps:
1. Go to https://us.sulekha.com/.
   If not logged in, stop and ask the user to log in manually.
2. Click "Post your Need", then click "Post your Room/House listing".
3. On Step 1, select:
   - "{ad.get('needText', 'I have a room to rent')}"
   - "{ad.get('roomTypeText', 'Shared Room')}"
   - "{ad.get('postedByText', 'I am an existing tenant')}"
   Then click "Continue".
4. On Step 2, fill the form using this exact data:
   - City / Street Address: {ad.get('city', '')} (pick the matching autocomplete suggestion)
   - Zipcode: {ad.get('zipcode', '')}
   - Accommodates: {ad.get('accommodates', '1')}
   - Expected Rent: {ad.get('price', '')}
   - Price Mode: {ad.get('priceMode', 'Per Month')}
   - Furnishing: {ad.get('furnishing', 'Fully Furnished')}
   - Title: {ad.get('title', '')}
   - Description: {ad.get('description', '')}
   - Contact Name: {contact.get('name', '')}
   - Contact Email: {contact.get('email', '')}
5. IMPORTANT: Do NOT click the final "Continue" / Submit button on Step 2.
   Stop once all fields are filled so the user can review and submit manually.
""".strip()

    agent = Agent(
        task=task,
        llm=llm,
        browser=browser,
        judge=False,
    )
    result = await agent.run(max_steps=40)
    print(f"\nAgent finished (status={result.status}, steps={result.steps}).")
    if result.error:
        print(f"Error: {result.error}")
    if final := result.final_result():
        print(final)

    if result.steps > 0:
        await asyncio.to_thread(
            input,
            "\nReview the filled form in the browser, then press Enter here to close the browser...",
        )


async def main() -> None:
    parser = argparse.ArgumentParser(description="Sulekha Roommates ad poster using browser-use")
    parser.add_argument(
        "--login",
        action="store_true",
        help="Open Sulekha US for manual login and save session to .pw-profile/",
    )
    parser.add_argument(
        "--ad",
        type=Path,
        default=AD_PATH,
        help="Path to ad JSON file (default: ad.json)",
    )
    parser.add_argument(
        "--provider",
        choices=["anthropic", "mistral", "openai", "google"],
        default=os.getenv("LLM_PROVIDER", "mistral"),
        help="LLM provider: mistral (default), anthropic, openai (supports OPENAI_BASE_URL / GitHub Models / Ollama), or google",
    )
    parser.add_argument(
        "--model",
        default=None,
        help="Model name (defaults: mistral-large-latest, claude-sonnet-4-5, gpt-4o, gemini-2.5-flash)",
    )
    args = parser.parse_args()

    PROFILE_DIR.mkdir(parents=True, exist_ok=True)
    if args.login:
        await run_login()
        return

    llm = build_llm(args.provider, args.model)
    ad = load_ad(args.ad)
    browser = Browser(
        "chromium",
        headless=False,
        user_data_dir=PROFILE_DIR,
        keep_alive=True,
    )

    try:
        await run_post(browser, ad, llm)
    finally:
        await browser.stop()


if __name__ == "__main__":
    asyncio.run(main())
