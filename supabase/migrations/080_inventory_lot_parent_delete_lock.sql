-- ============================================================================
-- Migration 080: Deny hard deletion of reagent lot-to-lot parent studies
-- Additive follow-up to 079. Does not edit applied migrations, including 079.
-- Apply only to the isolated Preview project until separately authorized.
--
-- The application updates or soft-deletes inventory_reagent_lot_comparisons.
-- It does not hard-delete those parent rows. The remaining FOR ALL manage
-- policy allowed an authorized inventory.manage writer to DELETE a parent in
-- any status. Child result rows then disappeared through ON DELETE CASCADE,
-- including locked submitted, pending review, pending approval, approved,
-- and rejected studies.
-- ============================================================================

BEGIN;

DROP POLICY IF EXISTS inventory_reagent_lot_manage ON public.inventory_reagent_lot_comparisons;
DROP POLICY IF EXISTS inventory_reagent_lot_insert ON public.inventory_reagent_lot_comparisons;
DROP POLICY IF EXISTS inventory_reagent_lot_update ON public.inventory_reagent_lot_comparisons;
DROP POLICY IF EXISTS inventory_reagent_lot_delete ON public.inventory_reagent_lot_comparisons;

CREATE POLICY inventory_reagent_lot_insert ON public.inventory_reagent_lot_comparisons
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission('inventory.manage'));

CREATE POLICY inventory_reagent_lot_update ON public.inventory_reagent_lot_comparisons
  FOR UPDATE TO authenticated
  USING (public.has_permission('inventory.manage'))
  WITH CHECK (public.has_permission('inventory.manage'));

-- No DELETE policy: authenticated hard delete of parent studies is denied.
-- Result-row replacement remains available through
-- inventory_reagent_lot_results_delete while the parent is draft or returned.

COMMIT;
