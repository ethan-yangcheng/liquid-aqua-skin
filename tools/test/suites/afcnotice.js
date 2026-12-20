test('verified calibration change opens a localized dialog and closes normally',function(T){
 openAfcChangeNotice('Test profile',1,1.053);
 T.ok(T.el('#afcChangeOverlay').classList.contains('show'),'visible');
 T.eq(T.el('#afcChangeTitle').textContent,t('afcChangedTitle'),'localized title');
 T.eq(T.el('#afcChangeOld').textContent,'×1.000','previous');
 T.eq(T.el('#afcChangeNew').textContent,'×1.053','verified new value');
 T.ok(T.el('#afcChangeProfile').textContent.indexOf('Test profile')>=0,'profile shown');
 T.el('#afcChangeClose').click();
 T.ok(!T.el('#afcChangeOverlay').classList.contains('show'),'dismissed');
});
