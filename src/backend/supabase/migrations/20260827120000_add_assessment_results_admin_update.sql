-- Lets an admin correct a student's stored assessment result (pathway scores,
-- primary pathway, secondary strengths) after the fact. assessment_results
-- previously had SELECT and INSERT policies only — no UPDATE at all.
create policy assessment_results_admin_update on assessment_results
    for update using (is_admin()) with check (is_admin());
