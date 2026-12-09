(() => {
  const money = value => '₦' + Number(value || 0).toLocaleString('en-NG', {maximumFractionDigits:2});
  const msg = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value || ''; };
  const isSupportedDocument = file => file && (['image/jpeg','image/png','image/webp','application/pdf'].includes(file.type)) && file.size <= 10 * 1024 * 1024;

  // The blue tick is the same identity marker everywhere existing profile UI calls verifiedBadge().
  verifiedBadge = function(person) {
    return person?.is_verified ? '<span class="verified-badge" title="Verified FACEAPP account" aria-label="Verified account"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.4 8.2 3 3 6.3-6.4"/></svg></span>' : '';
  };

  // Include verification state in DM participant profiles so the badge appears in chat headers.
  loadChatParticipants = async function(rows) {
    const ids=[...new Set((rows||[]).map(x=>x.user_id).filter(Boolean))];
    if(!ids.length)return [];
    const {data,error}=await db.from('profiles').select('id,display_name,username,avatar_url,is_verified').in('id',ids);
    if(error)throw error;
    const byId=new Map((data||[]).map(p=>[p.id,p]));
    return (rows||[]).map(row=>({...row,profiles:byId.get(row.user_id)||null}));
  };

  const originalMenu = menu;
  menu = async function(view) {
    await originalMenu(view);
    const list = view.querySelector('.face-menu-list');
    if (list && !list.querySelector('[data-open-verification]')) {
      const button = document.createElement('button');
      button.className = 'menu-item';
      button.type = 'button';
      button.dataset.openVerification = '1';
      const {data:adminAccess,error:adminAccessError}=await db.from('verification_admins').select('user_id').eq('user_id',user.id).maybeSingle();
      button.innerHTML = !adminAccessError && adminAccess ? 'Verification Admin Center <span>›</span>' : 'Verification & blue badge <span>›</span>';
      list.appendChild(button);
      button.addEventListener('click', async () => {
        const account = document.getElementById('accountPanel');
        try { sessionStorage.setItem('faceapp:verification-panel-open', '1'); } catch(e) {}
        account.classList.remove('hidden');
        account.scrollIntoView({behavior:'smooth',block:'start'});
        await mountVerificationPanel(account);
        if (!adminAccessError && adminAccess) account.querySelector('.verification-admin')?.scrollIntoView({behavior:'smooth',block:'start'});
      });
    }
    // Re-open the verification subpanel if Android/WebView re-renders Menu after returning from the gallery.
    let restoreVerification = false;
    try { restoreVerification = sessionStorage.getItem('faceapp:verification-panel-open') === '1'; } catch(e) {}
    if (restoreVerification) {
      const account = document.getElementById('accountPanel');
      if (account) {
        account.classList.remove('hidden');
        await mountVerificationPanel(account);
      }
    }
  };

  // Clear the remembered subpanel only when the member deliberately navigates to another main section.
  document.addEventListener('click', event => {
    const navButton = event.target?.closest?.('[data-nav]');
    if (navButton && navButton.dataset.nav !== 'Menu') {
      try { sessionStorage.removeItem('faceapp:verification-panel-open'); } catch(e) {}
    }
  }, true);

  window.openFaceAppVerificationAdmin = async function(account){const target=account||document.getElementById('accountPanel');if(!target)return;target.classList.remove('hidden');await mountVerificationPanel(target);};

  async function mountVerificationPanel(account) {
    let block = account.querySelector('.verification-block');
    if (!block) {
      block = document.createElement('section');
      block.className = 'verification-block';
      account.appendChild(block);
    }
    block.innerHTML = '<h3>FACEAPP verification</h3><p class="muted small">Get the blue verified badge beside your name across FACEAPP. Payment is checked separately and never guarantees approval.</p><div id="verificationUserPanel"><div class="empty">Loading verification options…</div></div><div id="verificationAdminPanel"></div>';
    const [{data:settings,error:settingsError},{data:own,error:ownError},{data:adminRow,error:adminError}] = await Promise.all([
      db.from('verification_settings').select('fee_ngn,payment_instructions').eq('id',true).maybeSingle(),
      db.from('verification_requests').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(1).maybeSingle(),
      db.from('verification_admins').select('user_id').eq('user_id',user.id).maybeSingle()
    ]);
    const panel = document.getElementById('verificationUserPanel');
    if (settingsError || ownError) {
      panel.innerHTML = '<div class="notice">'+esc(settingsError?.message || ownError?.message)+'</div>';
      return;
    }
    const fee = Number(settings?.fee_ngn || 0);
    const current = own;
    if (profile?.is_verified) {
      panel.innerHTML = '<div class="verify-success"><span class="verified-badge">✓</span><b>Your account is verified.</b><p class="muted small">Your blue badge is active across FACEAPP.</p></div>';
    } else {
      const statusText = current ? ({
        unpaid:'Payment not submitted',
        submitted:'Payment awaiting confirmation',
        confirmed:'Payment confirmed — application awaiting admin review',
        rejected:'Not approved',
        refunded:'Payment reversed'
      }[current.payment_status] || current.status || 'Application received') : '';
      panel.innerHTML = (current ? '<div class="verify-status"><b>Latest application:</b> '+esc(statusText)+'</div>'+(current.decision_reason?'<p class="hint">'+esc(current.decision_reason)+'</p>':'') : '') +
        (current && current.payment_status !== 'rejected' && current.status !== 'rejected' ? '' :
        '<div class="verify-payment-instructions"><div class="verify-row"><span>Verification fee</span><strong>'+money(fee)+'</strong></div><p class="muted small">'+esc(settings?.payment_instructions || 'Payment instructions have not been configured yet. Check back soon.')+'</p></div>' +
        '<form id="verificationApplicationForm" class="verify-application-form"><label class="auth-label" for="verifyLegalName">Full legal name</label><input class="field" id="verifyLegalName" name="full_name" maxlength="120" required placeholder="Name on your identity document"><label class="auth-label" for="verifyReason">Why are you requesting verification?</label><textarea class="field" id="verifyReason" name="reason" maxlength="1000" required placeholder="Tell us why your account should be verified"></textarea><label class="auth-label" for="verifyReference">Payment reference / transfer narration</label><input class="field" id="verifyReference" name="payment_reference" maxlength="160" required placeholder="Enter your transaction reference"><label class="auth-label" for="verifyDocument">Payment proof / identity document (JPG, PNG, WEBP or PDF; max 10 MB)</label><input class="field" id="verifyDocument" type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf" required><p class="muted small">Your payment proof / identity document is stored in a private folder. Only you and authorized FACEAPP verification admins can access it.</p><button class="primary" id="submitVerification">Submit payment proof and application</button><p class="hint" id="verificationSubmitHint"></p></form>');
    }
    if (!adminError && adminRow) await mountVerificationAdmin(document.getElementById('verificationAdminPanel'), settings);
    else if (adminError) document.getElementById('verificationAdminPanel').innerHTML = '<div class="notice">Could not check admin access: '+esc(adminError.message)+'</div>';
  }

  async function mountVerificationAdmin(target, settings) {
    if (!target) return;
    const {data:rows,error} = await db.from('verification_requests').select('id,user_id,full_name,reason,status,payment_status,payment_reference,amount_ngn,document_path,decision_reason,created_at').order('created_at',{ascending:false}).limit(100);
    if (error) { target.innerHTML = '<div class="notice">Admin panel: '+esc(error.message)+'</div>'; return; }
    const {data:people} = await db.from('profiles').select('id,display_name,username,avatar_url,is_verified').in('id',[...new Set((rows||[]).map(x=>x.user_id))]);
    const byId = new Map((people||[]).map(x=>[x.id,x]));
    target.innerHTML = '<div class="verification-admin"><div class="verification-admin-heading"><div><p class="eyebrow">FACEAPP STAFF TOOLS</p><h2>Verification Admin Center</h2><p class="muted small">Review payment evidence, inspect identity documents, and make final badge decisions.</p></div><span class="verification-admin-shield" aria-hidden="true">✓</span></div><div class="verification-admin-stats"><div><strong>'+rows.filter(x=>x.payment_status==='submitted').length+'</strong><span>Payments to check</span></div><div><strong>'+rows.filter(x=>x.payment_status==='confirmed'&&x.status!=='approved').length+'</strong><span>Identity reviews</span></div><div><strong>'+rows.filter(x=>x.status==='approved').length+'</strong><span>Approved</span></div></div><p class="muted small">Manage the fee and instructions, confirm payments, then review identity applications.</p><form id="verificationSettingsForm"><label class="auth-label" for="verificationFee">Fee (NGN)</label><input class="field" id="verificationFee" type="number" min="0" step="100" required value="'+Number(settings?.fee_ngn||0)+'"><label class="auth-label" for="verificationInstructions">Payment instructions</label><textarea class="field" id="verificationInstructions" maxlength="1500" required>'+esc(settings?.payment_instructions||'')+'</textarea><button class="secondary">Save fee and instructions</button><p class="hint" id="verificationSettingsHint"></p></form><div class="divider-line"></div><h3>Applications</h3><div id="verificationApplications">'+((rows||[]).map(row=>{
      const person=byId.get(row.user_id)||{};
      return '<article class="verification-admin-row" data-verification-row="'+row.id+'"><div class="verify-row"><b>'+esc(row.full_name)+'</b><span>'+esc(row.payment_status)+'</span></div><div class="muted small">'+esc(person.display_name||person.username||row.user_id)+' · '+new Date(row.created_at).toLocaleString()+'</div><p class="small">'+esc(row.reason||'')+'</p><p class="small">Reference: '+esc(row.payment_reference||'—')+' · Amount: '+money(row.amount_ngn)+'</p><p class="hint" id="verifyAdminHint-'+row.id+'">'+esc(row.decision_reason||'')+'</p><div class="profile-actions"><button class="secondary" type="button" data-verification-document="'+row.id+'">View submitted proof / ID</button>'+(row.payment_status==='submitted'?'<button class="secondary" type="button" data-payment-confirm="'+row.id+'">Confirm payment</button><button class="secondary" type="button" data-payment-reject="'+row.id+'">Reject payment</button>':'')+(row.payment_status==='confirmed'&&row.status!=='approved'?'<button class="primary" type="button" data-verification-approve="'+row.id+'">Approve & verify</button><button class="secondary" type="button" data-verification-reject="'+row.id+'">Reject application</button>':'')+'</div></article>';
    }).join('')||'<div class="empty">No verification applications yet.</div>')+'</div></div>';
    document.getElementById('verificationSettingsForm').onsubmit = async e => {
      e.preventDefault();
      const button=e.currentTarget.querySelector('button'); button.disabled=true;
      const {error}=await db.from('verification_settings').update({fee_ngn:Number(document.getElementById('verificationFee').value),payment_instructions:document.getElementById('verificationInstructions').value.trim(),updated_at:new Date().toISOString(),updated_by:user.id}).eq('id',true);
      msg('verificationSettingsHint',error?.message||'Verification settings saved.');
      button.disabled=false;
    };
    target.querySelectorAll('[data-verification-document]').forEach(button=>button.onclick=async()=>{
      const row=rows.find(x=>x.id===button.dataset.verificationDocument); if(!row?.document_path){showInlineActionMessage('No identity document was attached.','error');return}
      button.disabled=true;
      try{
        const {data,error}=await db.storage.from('verification-documents').createSignedUrl(row.document_path,300);
        if(error)throw error;
        const url=data?.signedUrl;if(!url)throw new Error('Could not create a secure document link.');
        let viewer=document.getElementById('verificationDocumentViewer');
        if(!viewer){viewer=document.createElement('div');viewer.id='verificationDocumentViewer';viewer.className='verification-document-viewer';viewer.innerHTML='<div class="verification-document-dialog" role="dialog" aria-modal="true" aria-label="Identity document"><div class="verification-document-toolbar"><b>Identity document</b><button type="button" class="secondary" id="closeVerificationDocument">Close</button></div><div class="verification-document-content" id="verificationDocumentContent"></div></div>';document.body.appendChild(viewer);viewer.addEventListener('click',e=>{if(e.target===viewer||e.target.closest('#closeVerificationDocument'))viewer.remove()});}
        const content=viewer.querySelector('#verificationDocumentContent');content.replaceChildren();
        const ext=(row.document_path.split('.').pop()||'').toLowerCase();
        if(['jpg','jpeg','png','webp','gif'].includes(ext)){const img=document.createElement('img');img.src=url;img.alt='Uploaded identity document';content.appendChild(img);}
        else if(ext==='pdf'){const frame=document.createElement('iframe');frame.src=url;frame.title='Identity document PDF';content.appendChild(frame);}
        else{const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';link.textContent='Open identity document';content.appendChild(link);}
      }catch(error){showInlineActionMessage('Unable to view identity document: '+(error.message||error),'error')}
      finally{button.disabled=false;}
    });
    target.querySelectorAll('[data-payment-confirm]').forEach(button=>button.onclick=()=>updateVerificationRow(button.dataset.paymentConfirm,{payment_status:'confirmed',status:'pending',reviewed_by:user.id,reviewed_at:new Date().toISOString(),decision_reason:'Payment confirmed. Application is ready for identity review.'}));
    target.querySelectorAll('[data-payment-reject]').forEach(button=>button.onclick=async()=>{
      const reason=await faceappDialog({title:'Reject payment',message:'Enter the reason payment could not be confirmed.',kind:'prompt',placeholder:'Reason for rejection',confirmLabel:'Continue'}); if(reason===null)return;
      await updateVerificationRow(button.dataset.paymentReject,{payment_status:'rejected',status:'rejected',reviewed_by:user.id,reviewed_at:new Date().toISOString(),decision_reason:reason.trim()||'Payment could not be confirmed.'});
    });
    target.querySelectorAll('[data-verification-approve]').forEach(button=>button.onclick=async()=>{
      if(!await faceappDialog({title:'Approve verification?',message:'Approve this identity application and activate the blue verified badge?',confirmLabel:'Approve'}))return;
      const row=rows.find(x=>x.id===button.dataset.verificationApprove);
      const {error}=await db.rpc('admin_set_verification_status',{p_request_id:row.id,p_approve:true,p_reason:'Identity verified and approved.'});
      if(error){showInlineActionMessage(error.message,'error');return}
      showInlineActionMessage('Application approved. Blue badge activated.','success');
      await loadProfile(); await mountVerificationPanel(document.getElementById('accountPanel'));
    });
    target.querySelectorAll('[data-verification-reject]').forEach(button=>button.onclick=async()=>{
      const reason=await faceappDialog({title:'Reject application',message:'Give the applicant a reason for rejection.',kind:'prompt',placeholder:'Reason for rejection',confirmLabel:'Reject',danger:true}); if(reason===null)return;
      const {error}=await db.rpc('admin_set_verification_status',{p_request_id:button.dataset.verificationReject,p_approve:false,p_reason:reason.trim()||'Application not approved.'});
      if(error){showInlineActionMessage(error.message,'error');return}
      await mountVerificationPanel(document.getElementById('accountPanel'));
    });
  }

  async function updateVerificationRow(id, updates) {
    const {error}=await db.from('verification_requests').update(updates).eq('id',id);
    if(error){showInlineActionMessage(error.message,'error');return}
    await mountVerificationPanel(document.getElementById('accountPanel'));
  }

  // Android WebView may emit a back/popstate event when its photo picker closes.
  const markPickerOpen = () => { nativeFilePickerOpen = true; window.__faceappPickerPending = true; };
  const releasePickerGuard = () => {
    // Keep the guard through the WebView focus/popstate callbacks after the chooser returns.
    setTimeout(() => { nativeFilePickerOpen = false; window.__faceappPickerPending = false; }, 5000);
  };
  document.addEventListener('pointerdown', event => { if (event.target?.id === 'verifyDocument') markPickerOpen(); }, true);
  document.addEventListener('click', event => { if (event.target?.id === 'verifyDocument') markPickerOpen(); }, true);
  document.addEventListener('change', event => { if (event.target?.id === 'verifyDocument') releasePickerGuard(); }, true);
  window.addEventListener('focus', () => { if (nativeFilePickerOpen) releasePickerGuard(); });
  document.addEventListener('submit', async event => {
    if (event.target?.id !== 'verificationApplicationForm') return;
    event.preventDefault();
    const form=event.target,button=document.getElementById('submitVerification'),file=document.getElementById('verifyDocument').files[0];
    if(!isSupportedDocument(file)){msg('verificationSubmitHint','Choose a JPG, PNG, WEBP or PDF document (up to 10 MB).');return}
    const reference=document.getElementById('verifyReference').value.trim();
    if(!reference){msg('verificationSubmitHint','Enter your payment reference.');return}
    button.disabled=true;msg('verificationSubmitHint','Uploading your identity document securely…');
    try {
      const {data:settings,error:settingsError}=await db.from('verification_settings').select('fee_ngn').eq('id',true).single();
      if(settingsError)throw settingsError;
      const ext=file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g,'');
      const path=user.id+'/'+crypto.randomUUID()+'.'+ext;
      const {error:uploadError}=await db.storage.from('verification-documents').upload(path,file,{contentType:file.type,upsert:false});
      if(uploadError)throw uploadError;
      const data=new FormData(form);
      const {error}=await db.from('verification_requests').insert({user_id:user.id,full_name:String(data.get('full_name')).trim(),reason:String(data.get('reason')).trim(),status:'pending',payment_status:'submitted',payment_reference:reference,amount_ngn:Number(settings.fee_ngn),document_path:path});
      if(error){await db.storage.from('verification-documents').remove([path]);throw error}
      msg('verificationSubmitHint','Submitted. FACEAPP will confirm your payment before reviewing your identity.');
      await mountVerificationPanel(document.getElementById('accountPanel'));
    } catch(error) { msg('verificationSubmitHint',error.message||'Could not submit your application.'); }
    finally { if(document.getElementById('submitVerification'))document.getElementById('submitVerification').disabled=false; }
  });
})();