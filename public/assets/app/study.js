// A short observation exercise per rhythm. Times refer to the actual
// synthetic events, never the patient's physiology or a measured PR.
export function stopsFor(id,r,lang) {
 const l=(tr,en,es)=>({tr,en,es})[lang];
 const step=(time,tr,en,es,ask=false)=>({time,text:l(tr,en,es),ask});
 const a=r.atrial.map(b=>b.t),v=r.ventricular.map(b=>b.t);
 if(id==='mobitz')return [
  step(v[0],'İlk P dalgasını bir QRS izliyor. Aralarındaki mesafeye bak.','A QRS follows the first P wave. Note the gap.','Un QRS sigue a la primera P. Observa la distancia.'),
  step(v[1],'İkinci P ile QRS arasındaki süre uzadı.','The second P and QRS are farther apart.','Aumenta la separación entre la segunda P y el QRS.'),
  step(v[2],'Üçüncü atımda PR daha da uzun.','The third PR interval is longer still.','El tercer intervalo PR es aún más largo.'),
  step(a[3]+.055,'Dördüncü P göründü. Ardından bir QRS bekliyor musun?','Here is the fourth P. Will a QRS follow?','Aquí está la cuarta P. ¿La seguirá un QRS?',true),
  step(a[3]+.24,'Uyarı ventriküllere geçmedi. Bu P’nin ardından QRS yok. Modelde karıncıklar da kasılmadı.','The impulse did not reach the ventricles. No QRS follows this P. The model shows no ventricular contraction.','El impulso no llegó a los ventrículos. No hay QRS tras esta P ni contracción ventricular en el modelo.'),
  step(r.period+v[0],'İletim yeniden başladı. PR ilk atımdaki kadar kısa.','Conduction resumes. PR is back to its initial length.','Se reanuda la conducción. El PR vuelve a su duración inicial.')
 ];
 if(id==='pvc')return [
  step(v[1],'Bu olağan QRS’nin genişliğine ve önceki atımla arasındaki süreye bak.','Note the width and timing of this ordinary QRS.','Observa la duración y el momento de este QRS habitual.'),
  step(v[2]-.11,'Ritim aynı aralıkla sürse sıradaki QRS nereye düşerdi?','Where would the next QRS fall at the previous rhythm?','¿Dónde aparecería el siguiente QRS si siguiera el ritmo anterior?',true),
  step(v[2]-.014,'Geniş kompleks erken geldi. Turkuaz iz bu kez ventrikülden başlıyor.','A wide complex arrives early. The teal path now starts in the ventricle.','El complejo ancho se adelanta. El trazo turquesa ahora parte del ventrículo.'),
  step(v[3],'Sonraki dar QRS’ye kadar geçen süreyi karşılaştır.','Compare the longer gap before the next narrow QRS.','Compara la pausa hasta el siguiente QRS estrecho.')
 ];
 if(id==='af')return [
  step(v[0],'Tekrarlayan, belirgin P dalgaları aramayı dene.','Look for distinct, repeating P waves.','Busca ondas P claras y repetidas.'),
  step(v[1],'İlk iki R arasındaki aralığa bak. Sonraki R aynı uzaklıkta mı olacak?','Note the first R–R interval. Will the next one match?','Observa el primer intervalo R–R. ¿Será igual el siguiente?',true),
  step(v[2],'Bu aralık daha kısa. Modelde düzenli bir kulakçık kasılması yok.','This interval is shorter. The model shows no coordinated atrial contraction.','El intervalo es más corto. No hay contracción auricular coordinada en el modelo.'),
  step(v[4],'Şimdi aralık uzadı. R tepelerini soldan sağa karşılaştır.','Now the interval is longer. Compare the R peaks from left to right.','Ahora se alarga el intervalo. Compara los picos R de izquierda a derecha.')
 ];
 if(id==='flutter')return [
  step(v[0],'İlk QRS’yi işaretle. Kulakçıktaki altın renkli izi takip et.','Find the first QRS and follow the gold atrial loop.','Localiza el primer QRS y sigue el circuito dorado.'),
  step(a[1]+.045,'Kulakçıktaki her turdan sonra bir QRS geliyor mu?','Does each atrial cycle produce a QRS?','¿Aparece un QRS tras cada ciclo auricular?',true),
  step(r.period+a[0],'İki kulakçık çevrimi gördün. İkinci QRS henüz gelmedi.','Two atrial cycles have passed. The second QRS is still ahead.','Han pasado dos ciclos auriculares. El segundo QRS aún no ha llegado.'),
  step(r.period+v[0],'Bu 2:1 örneğinde iki kulakçık uyarısına bir QRS düşüyor.','In this 2:1 example there is one QRS per two atrial impulses.','En este ejemplo 2:1 hay un QRS por cada dos impulsos auriculares.')
 ];
 if(id==='vt')return [
  step(v[0],'Turkuaz izin ventrikülde başladığı yere bak.','Find the start of the teal path in the ventricle.','Localiza el inicio del trazo turquesa en el ventrículo.'),
  step(v[1],'İki geniş kompleksin biçimini karşılaştır. Sıradaki nasıl görünecek?','Compare these two wide complexes. What shape comes next?','Compara los dos complejos anchos. ¿Qué forma tendrá el siguiente?',true),
  step(v[2],'Üçüncü kompleks de benzer biçimde. Modelde kulakçıklar kendi ritminde ilerliyor.','The third complex has a similar shape. In this model the atria keep their own rhythm.','El tercer complejo es similar. En este modelo las aurículas siguen su propio ritmo.')
 ];
 return [
  step(a[0],'P dalgasında altın renkli iz kulakçıklara yayılıyor.','At the P wave the gold signal spreads through the atria.','Durante la P la señal dorada se propaga por las aurículas.'),
  step(a[0]+.084,'Kulakçıklar kasılırken uyarı AV düğümde yavaşlıyor.','As the atria contract, conduction slows at the AV node.','Mientras se contraen las aurículas, el impulso se retrasa en el nodo AV.'),
  step(v[0],'QRS başladı. Elektriksel uyarı ile karıncıkların kasılması aynı anda mı?','The QRS has started. Do electrical activation and ventricular contraction start together?','Empieza el QRS. ¿Coinciden la activación eléctrica y la contracción ventricular?',true),
  step(v[0]+.134,'Önce elektriksel uyarı geldi. Şimdi modelde karıncıkların kısalıp burulduğuna bak.','Electrical activation came first. Now watch the ventricles shorten and twist.','Primero llegó la activación eléctrica. Observa ahora el acortamiento y la torsión de los ventrículos.'),
  step(v[0]+(r.tDelay??.245),'T dalgası ventriküllerin repolarizasyonunu gösterir. Kas hareketi modelin yorumudur.','The T wave shows ventricular repolarization. Muscle movement is illustrative.','La onda T representa la repolarización ventricular. El movimiento muscular es ilustrativo.'),
  step(v[0]+r.period,'İki R tepesi arasını ölç. Bu ritimde bir çevrim yaklaşık '+Math.round(1000*r.period)+' ms.','Measure the two R peaks. One cycle here is about '+Math.round(1000*r.period)+' ms.','Mide el intervalo R–R. Un ciclo dura unos '+Math.round(1000*r.period)+' ms.')
 ];
}
