"""Public Health Library article endpoints.

Public access: no authentication is required (per MASTER_SPECIFICATION).
Only published articles are exposed.
"""

import re
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.core.database import get_db, Article as ArticleModel

router = APIRouter(prefix="/articles", tags=["articles"])

ARTICLE_CATEGORIES = [
    "General Health",
    "Nutrition",
    "Sleep",
    "Physical Wellbeing",
    "Mental Wellbeing",
    "Preventive Care",
    "Healthy Lifestyle",
]

WORDS_PER_MINUTE = 200


def reading_time_minutes(content: str) -> int:
    """Estimate reading time from the actual article content (200 wpm)."""
    words = len(re.findall(r"\S+", content or ""))
    return max(1, round(words / WORDS_PER_MINUTE))


def serialize_article(article: ArticleModel, include_content: bool = False) -> dict:
    data = {
        "id": article.id,
        "slug": article.slug,
        "title": article.title,
        "excerpt": article.excerpt,
        "category": article.category,
        "source_organization": article.source_organization,
        "source_url": article.source_url,
        "published_date": article.published_date.isoformat() if article.published_date else None,
        "last_reviewed_date": article.last_reviewed_date.isoformat() if article.last_reviewed_date else None,
        "is_featured": article.is_featured,
        "reading_time_minutes": reading_time_minutes(article.content),
    }
    if include_content:
        data["content"] = article.content
    return data


def _validate_category(category: Optional[str]) -> Optional[str]:
    if category is None:
        return None
    value = category.strip()
    if not value:
        return None
    if value not in ARTICLE_CATEGORIES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid category. Must be one of: {', '.join(ARTICLE_CATEGORIES)}",
        )
    return value


@router.get("/categories")
def get_article_categories(db: Session = Depends(get_db)):
    """List article categories with counts of published articles."""
    rows = (
        db.query(ArticleModel.category, func.count(ArticleModel.id))
        .filter(ArticleModel.is_published == True)  # noqa: E712
        .group_by(ArticleModel.category)
        .all()
    )
    counts = {category: count for category, count in rows}
    return {
        "categories": [
            {"name": name, "article_count": counts.get(name, 0)}
            for name in ARTICLE_CATEGORIES
        ]
    }


@router.get("")
@router.get("/")
def list_articles(
    db: Session = Depends(get_db),
    search: Optional[str] = Query(None, max_length=200, description="Search title, excerpt and content"),
    category: Optional[str] = Query(None, max_length=100),
    featured: Optional[bool] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
):
    """List published articles with search, category filter and pagination."""
    query = db.query(ArticleModel).filter(ArticleModel.is_published == True)  # noqa: E712

    valid_category = _validate_category(category)
    if valid_category:
        query = query.filter(ArticleModel.category == valid_category)

    if featured is not None:
        query = query.filter(ArticleModel.is_featured == featured)

    if search:
        term = search.strip()
        if term:
            if len(term) > 200:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Search term is too long (maximum 200 characters)",
                )
            like = f"%{term}%"
            query = query.filter(
                or_(
                    ArticleModel.title.ilike(like),
                    ArticleModel.excerpt.ilike(like),
                    ArticleModel.content.ilike(like),
                )
            )

    query = query.order_by(ArticleModel.is_featured.desc(), ArticleModel.id.desc())
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    total_pages = (total + page_size - 1) // page_size if total else 0

    return {
        "articles": [serialize_article(a) for a in items],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
        "categories": ARTICLE_CATEGORIES,
    }


@router.get("/{slug}")
def get_article(slug: str, db: Session = Depends(get_db)):
    """Get a published article by slug."""
    article = (
        db.query(ArticleModel)
        .filter(
            ArticleModel.slug == slug,
            ArticleModel.is_published == True,  # noqa: E712
        )
        .first()
    )
    if article is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Article not found",
        )
    return serialize_article(article, include_content=True)
