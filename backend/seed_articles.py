"""Seed Health Library articles.

Idempotent: existing slugs are left untouched (no overwrite, no deletion).
Content is original, concise educational summaries attributed to their
source organizations. Source URLs and dates were verified against the
actual pages before being recorded. Run from the backend directory:

    .venv\\Scripts\\python.exe seed_articles.py
"""

from datetime import date

from app.core.database import SessionLocal, Article

ARTICLES = [
    {
        "slug": "balanced-nutrition-basics",
        "title": "Everyday Nutrition: Principles of a Balanced Diet",
        "category": "Nutrition",
        "excerpt": "A practical overview of the core principles of healthy eating, drawn from World Health Organization guidance.",
        "source_organization": "World Health Organization (WHO)",
        "source_url": "https://www.who.int/news-room/fact-sheets/detail/healthy-diet",
        "published_date": date(2026, 1, 26),
        "last_reviewed_date": None,
        "is_featured": True,
        "content": """Good nutrition is about your overall eating pattern over time, not a single meal or a single food. The World Health Organization (WHO) describes healthy diets through four core principles: adequacy, balance, moderation and diversity.

## The four principles

- **Adequacy** means meeting your body's needs for energy and nutrients without routinely exceeding them.
- **Balance** means matching the energy you take in with the energy you use.
- **Moderation** means limiting foods and ingredients that can harm health when eaten in excess, such as those high in salt, free sugars and unhealthy fats.
- **Diversity** means eating a range of foods across food groups, which makes it easier to cover your nutrient needs.

## What to build meals around

WHO guidance emphasizes minimally processed foods: vegetables, fruit, pulses, whole grains, nuts and seeds, and lean sources of protein. Frozen and canned produce can be good choices too when they do not have added sugar or excess sodium.

## Limits worth knowing

- **Salt (sodium):** WHO recommends adults keep salt intake below 5 g per day, which is about 2 g of sodium.
- **Free sugars:** WHO recommends less than 10% of daily energy from free sugars, and suggests further benefit below 5%.
- **Fats:** Unsaturated fats from fish, nuts, avocado and plant oils are preferable to saturated and industrially produced trans fats.

## A realistic approach

Eating well does not require perfect choices. Small, consistent changes such as adding a vegetable to a meal, choosing water more often, or swapping a salty snack for fruit can add up over time. Individual needs vary with age, health conditions and activity level, so speak with a doctor or dietitian for advice about your own situation.

*Source: [WHO, Healthy diet](https://www.who.int/news-room/fact-sheets/detail/healthy-diet). This is a general educational summary written by WellNest, not medical advice.*""",
    },
    {
        "slug": "physical-activity-everyday-health",
        "title": "Why Everyday Movement Matters",
        "category": "Physical Wellbeing",
        "excerpt": "Regular movement supports physical and mental wellbeing. Here is what public health guidance says, and how to start gently.",
        "source_organization": "World Health Organization (WHO)",
        "source_url": "https://www.who.int/news-room/fact-sheets/detail/physical-activity",
        "published_date": date(2026, 11, 4),
        "last_reviewed_date": None,
        "is_featured": False,
        "content": """Physical activity is any bodily movement that uses energy, including walking, cycling, household tasks, active play and sport. It does not have to mean a gym session.

## Why it matters

The World Health Organization (WHO) reports that regular activity supports both physical and mental health. In adults it contributes to preventing and managing conditions such as heart disease, cancer and diabetes, reduces symptoms of depression and anxiety, supports brain health and can improve overall wellbeing. In children and adolescents it supports growth, bone health and cognitive development.

Sitting for long periods is also worth noticing. WHO highlights that sedentary behaviour is associated with poorer health outcomes, so breaking up long periods of sitting with short movement breaks is a useful habit.

## How much is recommended

- For adults, WHO recommends at least 150 minutes of moderate-intensity activity per week (or an equivalent mix of moderate and vigorous activity), plus muscle-strengthening on at least two days.
- For children and adolescents, guidance is higher, averaging at least 60 minutes per day.
- WHO's clear message is that **any amount of activity is better than none** - all movement counts.

## Gentle ways to start

1. Choose something you enjoy, so it is easier to repeat.
2. Start with short walks, or a few minutes of stretching.
3. Break activity into small blocks if a long session feels difficult.
4. Gradually increase duration or intensity as it feels comfortable.

If you have a health condition, a disability, or have not been active recently, it can be sensible to speak with a healthcare professional about what is safe for you. Stop and seek advice if activity causes pain, dizziness or unusual breathlessness.

*Source: [WHO, Physical activity](https://www.who.int/news-room/fact-sheets/detail/physical-activity). This is a general educational summary written by WellNest, not medical advice.*""",
    },
    {
        "slug": "understanding-mental-health",
        "title": "Mental Health: More Than the Absence of Illness",
        "category": "Mental Wellbeing",
        "excerpt": "An introduction to how mental health is understood, the factors that shape it, and when to consider support.",
        "source_organization": "World Health Organization (WHO)",
        "source_url": "https://www.who.int/news-room/fact-sheets/detail/mental-health-strengthening-our-response",
        "published_date": date(2026, 9, 11),
        "last_reviewed_date": None,
        "is_featured": False,
        "content": """Mental health is a state of mental wellbeing that enables people to cope with the stresses of life, realize their abilities, learn and work well, and contribute to their community. It is not simply the absence of a mental health condition.

## A continuum, not a switch

The World Health Organization (WHO) describes mental health as existing on a complex continuum, experienced differently from person to person. At any moment, a mixture of individual, family, community and structural factors can protect or undermine it.

## Risk and protective factors

- **Individual factors** such as emotional skills, genetics and substance use can affect vulnerability.
- **Social and environmental factors** such as poverty, violence, inequality and discrimination can increase risk.
- **Protective factors** include supportive relationships, education, decent work, safe neighbourhoods and strong community ties.

No single factor reliably predicts what will happen to someone's mental health. Many people exposed to risk never develop a condition, while others are affected without a known cause.

## What can help

Everyday supports include staying connected with people you trust, regular movement and sleep, and finding moments of rest. When difficulties feel persistent or overwhelming, professional support can help. Effective treatments exist, and seeking help early is reasonable.

If you are in crisis or having thoughts of harming yourself, contact local emergency services or a crisis line in your area right away.

*Source: [WHO, Mental health](https://www.who.int/news-room/fact-sheets/detail/mental-health-strengthening-our-response). This is a general educational summary written by WellNest, not medical advice.*""",
    },
    {
        "slug": "sleep-and-your-health",
        "title": "Sleep and Your Health: Common Sleep Concerns",
        "category": "Sleep",
        "excerpt": "Sleep quality matters as much as quantity. A plain-language look at common sleep problems and when to ask a professional.",
        "source_organization": "MedlinePlus (US National Library of Medicine)",
        "source_url": "https://medlineplus.gov/sleepdisorders.html",
        "published_date": None,
        "last_reviewed_date": date(2025, 12, 4),
        "is_featured": True,
        "content": """Sleep is a natural process that helps the body restore energy, supports learning and memory, and keeps you healthy. MedlinePlus notes that both the number of hours and the quality of sleep matter: interrupted sleep can mean less time in the stages that help you feel rested.

## How much sleep?

Most adults need about 7 to 9 hours of sleep each night, though needs vary with age, lifestyle and health.

## Common types of sleep problems

- **Insomnia** - difficulty falling asleep or staying asleep.
- **Sleep-related breathing disorders** such as sleep apnea, where breathing repeatedly stops or becomes shallow during sleep.
- **Sleep-related movement disorders** such as restless legs syndrome.
- **Hypersomnia** - extreme daytime sleepiness, including conditions such as narcolepsy.
- **Circadian rhythm disorders** - trouble sleeping or waking at the right times, for example with shift work or jet lag.
- **Parasomnias** - unusual behaviours during sleep such as sleepwalking or talking.

## Signs worth discussing with a professional

MedlinePlus suggests asking a health care provider if you regularly take more than 30 minutes to fall asleep, wake repeatedly, feel very sleepy during the day, snore loudly or appear to stop breathing at night, or have uncomfortable leg sensations at rest. A provider can assess your history and decide whether a sleep study is appropriate.

## Habits that support sleep

- Keep a regular sleep and wake schedule.
- Create a quiet, dark, comfortable sleep environment.
- Limit caffeine and alcohol close to bedtime.
- Get regular movement during the day.

Sleep problems can be treated, often with lifestyle changes or behavioural therapy. Medicines and supplements should always be discussed with a provider first.

*Source: [MedlinePlus, Sleep Disorders](https://medlineplus.gov/sleepdisorders.html) (last updated 4 December 2025). This is a general educational summary written by WellNest, not medical advice.*""",
    },
    {
        "slug": "breathing-exercises-for-stress",
        "title": "Breathing Exercises for Everyday Stress",
        "category": "Mental Wellbeing",
        "excerpt": "A simple calming breathing technique you can try anywhere, summarized from NHS guidance.",
        "source_organization": "National Health Service (NHS), UK",
        "source_url": "https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/",
        "published_date": None,
        "last_reviewed_date": date(2026, 6, 12),
        "is_featured": True,
        "content": """Calming breathing can be a small, practical tool when you feel stressed. The NHS describes a simple technique that takes a few minutes and can be done anywhere.

## Getting comfortable

- Sit in a chair that supports your back, stand, or lie down.
- Loosen any clothing that restricts your breathing.
- Place your feet roughly hip-width apart and rest your arms.
- Let your breath flow as deep into your belly as feels comfortable, without forcing it.

## The technique

1. Breathe in gently through your nose, counting steadily from 1 to 5 if that helps. You may not reach 5 at first - that is fine.
2. Let the breath flow out gently through your mouth, counting from 1 to 5 again if you like.
3. Repeat for at least 5 minutes.

The NHS notes you will get the most benefit if you practise regularly, as part of your daily routine.

## Keeping it safe

Breathe comfortably and never force a breath hold. If you feel dizzy, uncomfortable or worse, stop and return to your normal breathing. Breathing exercises are a general wellbeing practice; they are not a substitute for professional care. If stress, anxiety or panic feel overwhelming or persistent, consider speaking with a qualified healthcare professional.

*Source: [NHS, Breathing exercises for stress](https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/) (last reviewed 12 June 2026). This is a general educational summary written by WellNest, not medical advice.*""",
    },
    {
        "slug": "tobacco-and-nicotine",
        "title": "Tobacco and Nicotine: What the Evidence Shows",
        "category": "Healthy Lifestyle",
        "excerpt": "Tobacco harms nearly every organ of the body, and no safe level of exposure exists. Here is what WHO reports, plus where to find support.",
        "source_organization": "World Health Organization (WHO)",
        "source_url": "https://www.who.int/news-room/fact-sheets/detail/tobacco",
        "published_date": date(2026, 6, 26),
        "last_reviewed_date": None,
        "is_featured": False,
        "content": """Tobacco use is one of the largest preventable causes of ill health worldwide. The World Health Organization (WHO) reports that tobacco damages nearly every organ in the body and contributes to cancer, heart disease, stroke, lung disease, reduced fertility, weakened immunity and premature death.

## Key points

- All forms of tobacco use are harmful, and **there is no safe level of exposure** to tobacco.
- Second-hand smoke also causes serious disease and is especially harmful to children.
- Nicotine is highly addictive and harmful, particularly for children, adolescents and young adults whose brains are still developing.
- E-cigarettes and other nicotine products are not harmless; WHO advises strong action to prevent their uptake by young people.

## Quitting

Many people who use tobacco want to quit. WHO notes that counselling and medication together can more than double the chance of success. Support can come from a healthcare professional, a quitline, or a local cessation service - asking for help is a practical step, not a failure.

## A non-judgemental note

Nicotine dependence is a health issue, not a character flaw. If you use tobacco and are not ready to quit, reducing exposure to others and learning about options is still worthwhile. If you are ready, professional support can make the process easier.

*Source: [WHO, Tobacco and nicotine](https://www.who.int/news-room/fact-sheets/detail/tobacco). This is a general educational summary written by WellNest, not medical advice.*""",
    },
    {
        "slug": "making-the-most-of-a-health-checkup",
        "title": "Making the Most of a Routine Health Checkup",
        "category": "Preventive Care",
        "excerpt": "Routine checkups focus on prevention. Here is what they typically include and how to prepare.",
        "source_organization": "MedlinePlus (US National Library of Medicine)",
        "source_url": "https://medlineplus.gov/healthcheckup.html",
        "published_date": None,
        "last_reviewed_date": date(2024, 2, 5),
        "is_featured": False,
        "content": """A routine checkup is different from a visit for an illness or injury. MedlinePlus explains that these visits focus on preventive care, which can include:

- **Screening tests** to look for conditions early, when they may be easier to manage. Which tests are relevant depends on your age, sex, overall health, family history and personal risk factors.
- **Vaccines** that help prevent diseases.
- **Education and counselling** to support informed decisions about topics such as diet, physical activity, alcohol, tobacco and other substances.

## Preparing for your visit

MedlinePlus suggests a few practical steps:

1. Review your family health history beforehand.
2. Check whether you are due for any screenings or vaccines.
3. Write down issues and questions you want to discuss.
4. Bring a list of medicines, vitamins and supplements you take.

## A realistic mindset

Checkups are a conversation, not a pass/fail exam. It is reasonable to ask why a test is recommended, what the result would mean, and what the next step would be. Your provider can help you weigh the benefits and limits of screening for your situation.

*Source: [MedlinePlus, Health Checkup](https://medlineplus.gov/healthcheckup.html) (last updated 5 February 2024). This is a general educational summary written by WellNest, not medical advice.*""",
    },
    {
        "slug": "common-cold-basics",
        "title": "The Common Cold: What Helps and When to Seek Advice",
        "category": "General Health",
        "excerpt": "Most colds clear up on their own. Here is what typically helps, and the warning signs that deserve a professional's attention.",
        "source_organization": "MedlinePlus (US National Library of Medicine)",
        "source_url": "https://medlineplus.gov/commoncold.html",
        "published_date": None,
        "last_reviewed_date": date(2022, 11, 16),
        "is_featured": False,
        "content": """The common cold is a mild infection of the nose and throat. Adults typically have two or three each year. Many different viruses can cause colds, which is why antibiotics - which target bacteria - do not help.

## Typical symptoms

Sneezing, a stuffy or runny nose, sore throat, coughing and headache. Symptoms often start a few days after exposure and can last 10 to 14 days.

## What usually helps

There is no cure, but self-care can ease symptoms while the cold runs its course:

- Get plenty of rest.
- Drink enough fluids.
- Use a clean humidifier or cool mist vaporizer.
- Gargle with warm salt water, or try saline nose drops.
- Over-the-counter medicines may help some symptoms, but read labels carefully. Children and teens should never take aspirin. Avoid doubling up on the same ingredient across different products, and check with a pharmacist or provider before giving cold medicine to children.

## When to seek advice

MedlinePlus recommends contacting a provider if you or your child have difficulty or fast breathing, signs of dehydration, fever lasting more than 4 days, symptoms lasting more than 10 days without improvement, or symptoms that improve and then worsen. People with weakened immune systems, asthma or chronic conditions should be especially attentive.

## Reducing spread

Frequent handwashing, avoiding touching your face with unwashed hands, covering coughs and sneezes, and staying home when sick can reduce transmission.

*Source: [MedlinePlus, Common Cold](https://medlineplus.gov/commoncold.html) (last updated 16 November 2022). This is a general educational summary written by WellNest, not medical advice.*""",
    },
    {
        "slug": "staying-hydrated",
        "title": "Staying Hydrated and Recognising Dehydration",
        "category": "General Health",
        "excerpt": "Dehydration means losing more fluid than you take in. Learn the everyday signs and when NHS guidance says to get urgent help.",
        "source_organization": "National Health Service (NHS), UK",
        "source_url": "https://www.nhs.uk/conditions/dehydration/",
        "published_date": None,
        "last_reviewed_date": date(2026, 5, 1),
        "is_featured": False,
        "content": """Dehydration happens when your body loses more fluids than it takes in. The NHS notes that if it is not treated, it can become a serious problem. Babies, children and older adults are at higher risk.

## Common signs

In adults and children: feeling thirsty, headache or light-headedness, dark yellow strong-smelling urine, peeing less often than usual, tiredness, and a dry mouth, lips or tongue. Babies may have sunken eyes, few or no tears when crying, fewer wet nappies, or be drowsy and irritable.

## What usually helps

Drink fluids if you have symptoms. If you feel sick, start with small sips and gradually drink more. Avoid caffeine and alcohol, which can worsen dehydration. A pharmacist can advise on oral rehydration solutions if you have been vomiting or have diarrhoea.

## When to get urgent help

The NHS advises asking for urgent advice (for example, NHS 111 in England or a same-day GP appointment) if:
- you feel unusually tired, or your child seems drowsy;
- you feel dizzy on standing and it does not pass;
- your urine is very dark or you are peeing much less than normal;
- you or your child are breathing quickly or have a fast heartbeat;
- a baby has sunken eyes, few tears or a sunken soft spot.

Call emergency services if there are signs of shock, such as blue, grey, pale or blotchy skin, cold skin, difficulty breathing, confusion, or being difficult to wake.

## Everyday prevention

Drink fluids regularly through the day, and more in hot weather, during exercise, or when unwell. Pale-coloured urine is a practical sign of adequate hydration for most people.

*Source: [NHS, Dehydration](https://www.nhs.uk/conditions/dehydration/) (last reviewed 1 May 2026). This is a general educational summary written by WellNest, not medical advice.*""",
    },
]


def main():
    db = SessionLocal()
    created = 0
    skipped = 0
    try:
        for data in ARTICLES:
            exists = db.query(Article).filter(Article.slug == data["slug"]).first()
            if exists:
                skipped += 1
                continue
            db.add(Article(**data))
            created += 1
        db.commit()
    finally:
        db.close()
    print(f"Seeded articles: {created} created, {skipped} already existed (left unchanged)")


if __name__ == "__main__":
    main()
