CREATE FUNCTION public.create_analysis(p_result jsonb,p_uploads jsonb,p_is_test boolean) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE aid uuid; uid uuid:=auth.uid(); BEGIN
IF uid IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
INSERT INTO analyses(user_id,is_test,result,banks) VALUES(uid,p_is_test,p_result,ARRAY(SELECT DISTINCT x->>'bank' FROM jsonb_array_elements(p_uploads) x)) RETURNING id INTO aid;
INSERT INTO uploads(user_id,is_test,analysis_id,bank,filename,fingerprint) SELECT uid,p_is_test,aid,x->>'bank',x->>'filename',x->>'fingerprint' FROM jsonb_array_elements(p_uploads) x;
INSERT INTO transactions(user_id,is_test,analysis_id,date,amount,description,bank,category) SELECT uid,p_is_test,aid,(x->>'date')::date,(x->>'amount')::numeric,x->>'description',x->>'bank',x->>'category' FROM jsonb_array_elements(p_result->'transactions') x;
INSERT INTO recurring_payments(user_id,is_test,analysis_id,payment_key,name,bank,monthly,months,total,labels) SELECT uid,p_is_test,aid,x->>'key',x->>'name',x->>'bank',(x->>'monthly')::numeric,(x->>'months')::int,(x->>'total')::numeric,x->'labels' FROM jsonb_array_elements(p_result->'recurring') x;
RETURN aid; END $$;
REVOKE ALL ON FUNCTION public.create_analysis(jsonb,jsonb,boolean) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.create_analysis(jsonb,jsonb,boolean) TO authenticated;
CREATE FUNCTION public.mark_payment(p_analysis uuid,p_key text,p_choice text) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE test boolean; BEGIN
UPDATE recurring_payments SET choice=p_choice WHERE analysis_id=p_analysis AND payment_key=p_key AND user_id=auth.uid() RETURNING is_test INTO test;
IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found'; END IF;
INSERT INTO events(user_id,is_test,name,details) VALUES(auth.uid(),test,'recurring_marked',jsonb_build_object('analysis_id',p_analysis,'choice',CASE WHEN p_choice='used' THEN 'пользуюсь' ELSE 'не пользуюсь' END)); END $$;
REVOKE ALL ON FUNCTION public.mark_payment(uuid,text,text) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.mark_payment(uuid,text,text) TO authenticated;
CREATE FUNCTION public.save_analysis(p_analysis uuid) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE test boolean; BEGIN
UPDATE analyses SET saved=true WHERE id=p_analysis AND user_id=auth.uid() RETURNING is_test INTO test;
IF NOT FOUND THEN RAISE EXCEPTION 'Analysis not found'; END IF;
INSERT INTO events(user_id,is_test,name,details) VALUES(auth.uid(),test,'analysis_saved',jsonb_build_object('analysis_id',p_analysis)); END $$;
REVOKE ALL ON FUNCTION public.save_analysis(uuid) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.save_analysis(uuid) TO authenticated;