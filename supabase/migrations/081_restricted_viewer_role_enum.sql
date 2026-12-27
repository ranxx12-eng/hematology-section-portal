-- ============================================================================
-- Migration 081: restricted_viewer enum value
-- PostgreSQL requires the new app_role value to be committed before 082 uses it.
-- Preview-only until a later authorized Production release.
-- ============================================================================

ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'restricted_viewer';
