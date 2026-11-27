CREATE TABLE "RatingVisibility" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "hideAnonymous" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "RatingVisibility_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "RatingVisibility_singleton" CHECK ("id" = 1)
);
