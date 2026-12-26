// ---------- Kurze Sprüche des Computers ----------
const SAY = {
  turn: [
    ['Mal sehen, was die Würfel sagen.', 'Let’s see what the dice say.'], ['Mein Zug. Zieh dich warm an.', 'My turn. Brace yourself.'], ['Hm, wo fange ich nur an …', 'Hm, where do I start …'],
    ['So, die Krone poliert sich nicht von allein.', 'Right, that crown won’t polish itself.'], ['Würfel, seid nett zu mir.', 'Dice, be nice to me.'], ['Tritt zurück, hier wird regiert.', 'Stand back, there is ruling to be done.'],
  ],
  joke: [
    ['Warum spielen Ritter so ungern Verstecken? Weil es immer scheppert.', 'Why are knights so bad at hide and seek? They always clank.'],
    ['Was sagt ein Schaf, das Fürst werden will? „Määäjestät!“', 'What do you call a sheep with a crown? Your Royal Baa-ness.'],
    ['Mein Burggraben ist undicht. Jetzt ist er nur noch ein Burggrübchen.', 'My moat has dried up. I’m trying not to get too a-moat-ional.'],
    ['Treffen sich zwei Räuber. Fragt der eine: „Und, was nimmst du so?“', 'Two robbers meet. One asks: “So, what do you take?” “Whatever isn’t nailed down.”'],
    ['Mein Hofnarr hat gekündigt. Er sagt, hier nimmt ihn keiner ernst.', 'My jester resigned. He says nobody here takes him seriously.'],
    ['Was macht ein Drache am Feierabend? Er brennt darauf, nach Hause zu kommen.', 'Why do dragons sleep all day? So they can fight knights.'],
    ['Ich wollte einen Witz über Lehm erzählen, aber der klebt so am Thema.', 'I had a joke about clay, but it needs firing up first.'],
    ['Warum ist der Müller immer so entspannt? Bei ihm läuft es wie gemahlen.', 'Why is the miller so relaxed? He just goes with the flour.'],
    ['Mein Schmied ist heute heiser. Er hat wohl zu viel Eisen im Feuer.', 'My blacksmith quit. He said the job had lost its spark.'],
    ['Ich habe meine Schafe gezählt. Mehr weiß ich nicht, ich bin eingeschlafen.', 'I tried counting my sheep. That’s all I know, I fell asleep.'],
    ['Was ist gelb und liegt am Fluss? Gold. Dachtest du an Sand? Deshalb bin ich reich.', 'I used to pan for gold, but it didn’t pan out.'],
    ['Der Hofbäcker wollte Fürst werden. Es ging aber nur um kleine Brötchen.', 'The court baker wants my throne. He says he kneads it.'],
  ],
  botCity: [
    ['Eine Stadt! Mein Fürstentum wächst.', 'A city! My principality grows.'], ['Die Mauern stehen – jetzt wird’s ernst.', 'The walls are up – now it gets serious.'], ['Hörst du die Glocken? Meine neue Stadt.', 'Hear the bells? My new city.'],
    ['Gestern Dorf, heute Stadt, morgen fehlen die Parkplätze für die Ochsenkarren.', 'Village yesterday, city today, no parking for ox carts tomorrow.'], ['Das Band ist durchgeschnitten, die Stadt ist eröffnet!', 'Ribbon cut, city open!'],
  ],
  botSettlement: [
    ['Eine neue Siedlung – und frische Felder dazu.', 'A new settlement – and fresh fields with it.'], ['Mein Reich wird größer.', 'My realm is getting bigger.'],
    ['Drei Häuser, ein Brunnen, und schon streiten die Nachbarn.', 'Three houses, one well, and the neighbours are already arguing.'], ['Schöne Aussicht hier. Die nehme ich.', 'Lovely view here. I’ll take it.'],
  ],
  botVP: [
    ['Noch ein Siegpunkt für mich.', 'Another victory point for me.'], ['Das wird sich auszahlen.', 'That will pay off.'],
    ['Hübsch, nicht wahr? Und es zählt auch noch.', 'Pretty, isn’t it? And it even counts.'], ['Das Bauamt war heute erstaunlich schnell.', 'The planning office was surprisingly quick today.'],
  ],
  botToken: [
    ['Das gehört jetzt mir.', 'That’s mine now.'], ['Danke, ich nehme das.', 'Thank you, I’ll take that.'],
    ['Steht mir gut, findest du nicht?', 'Suits me, don’t you think?'], ['Ich habe schon einen Platz dafür freigeräumt.', 'I’ve already cleared a spot for it.'],
  ],
  humanToken: [
    ['Na gut – vorerst gehört es dir.', 'Fine – it’s yours, for now.'], ['Das hole ich mir zurück.', 'I’ll take that back.'],
    ['Häng es nicht zu fest an die Wand.', 'Don’t nail it to the wall just yet.'], ['Pass gut darauf auf. Ich tue es nämlich auch.', 'Keep an eye on it. I certainly will.'],
  ],
  humanCity: [
    ['Respekt, eine Stadt.', 'Respect, a city.'], ['Nicht schlecht … gar nicht schlecht.', 'Not bad … not bad at all.'],
    ['Schöne Stadt. Gibt es dort auch ein Wirtshaus?', 'Nice city. Does it have an inn?'], ['Bei dir wird ja ständig gehämmert!', 'The hammering at your place never stops!'],
  ],
  humanNear: [
    ['Du kommst mir gefährlich nahe!', 'You’re getting dangerously close!'], ['Ich muss mich beeilen …', 'I need to hurry …'],
    ['Finger weg von der Krone, die ist frisch gestrichen!', 'Hands off the crown, it’s freshly painted!'], ['Wird es hier drin wärmer, oder liegt das an deinen Siegpunkten?', 'Is it getting hot in here, or is it your victory points?'],
  ],
  botNear: [
    ['Nur noch ein kleines Stück bis zur Krone.', 'Just a little more to the crown.'], ['Der Sieg ist zum Greifen nah.', 'Victory is within reach.'],
    ['Ich lasse schon mal den Thronsaal fegen.', 'I’m having the throne room swept already.'], ['Weiß jemand, welche Kopfgröße diese Krone hat?', 'Does anyone know what size that crown is?'],
  ],
  robbedHuman: [
    ['Die Räuber waren bei dir aber fleißig.', 'The robbers were busy at your place.'], ['Zu viele Vorräte locken Diebe an.', 'Too many stores attract thieves.'],
    ['Sieh es positiv: Jetzt musst du weniger zählen.', 'Look on the bright side: less to count now.'], ['Oh. Deine Speicher haben ja ein Echo.', 'Oh. Your storehouses have an echo now.'],
  ],
  robbedBot: [
    ['Autsch – meine schönen Vorräte!', 'Ouch – my lovely stores!'], ['Diese elenden Räuber …', 'Those wretched robbers …'],
    ['Alles weg! Sogar der Zettel mit „Bitte nicht stehlen“.', 'All gone! Even the “please don’t steal” sign.'], ['Gut, dann ist wenigstens aufgeräumt.', 'Well, at least the place is tidy now.'],
  ],
  attackOk: [
    ['Hah! Das saß.', 'Hah! That one landed.'], ['Überraschung!', 'Surprise!'],
    ['Nichts Persönliches. Na ja, ein bisschen.', 'Nothing personal. Well, a little.'], ['Mit freundlichen Grüßen von nebenan.', 'With kind regards from next door.'],
  ],
  attackFail: [
    ['Mist, daneben.', 'Drat, missed.'], ['Das ging nach hinten los …', 'That backfired …'],
    ['Das war nur eine Übung. Ehrlich.', 'That was just a drill. Honest.'], ['Wer hat diesen Würfel geschnitzt?', 'Who carved this die?'],
  ],
  defended: [
    ['Nicht mit mir!', 'Not with me!'], ['Gut, dass ich aufgepasst habe.', 'Good thing I was paying attention.'],
    ['Netter Versuch. Die Tür war übrigens offen.', 'Nice try. The door was open, by the way.'], ['Knapp vorbei ist auch vorbei.', 'A near miss is still a miss.'],
  ],
  hit: [
    ['Das war gemein.', 'That was mean.'], ['Das merke ich mir!', 'I’ll remember that!'],
    ['Aua! Und ich hatte gerade gefegt.', 'Ow! And I had just swept the floor.'], ['Das steht morgen in der Chronik!', 'That’s going in the chronicle!'],
  ],
  acceptOffer: [
    ['Abgemacht!', 'Deal!'], ['Einverstanden, das passt mir.', 'Agreed, that suits me.'],
    ['Hand drauf! Umtausch ausgeschlossen.', 'Shake on it! No refunds.'], ['Gern. Einpacken musst du selbst.', 'Gladly. You’ll have to wrap it yourself.'],
  ],
  declineOffer: [
    ['Nein danke – das hilft vor allem dir.', 'No thanks – that mostly helps you.'], ['Darauf lasse ich mich nicht ein.', 'I won’t go for that.'],
    ['Mein Kämmerer hat gerade sehr laut gehustet. Also nein.', 'My treasurer just coughed very loudly. So, no.'], ['Ein Angebot, das ich gut ablehnen kann.', 'An offer I can easily refuse.'],
  ],
  counter: [
    ['Ich hätte da einen Gegenvorschlag.', 'I have a counterproposal.'], ['Fast. Wie wäre es so herum?', 'Almost. How about this way round?'], ['Lass uns feilschen, dafür sind Märkte da.', 'Let’s haggle, that’s what markets are for.'],
  ],
  humanDeclined: [
    ['Schade, vielleicht beim nächsten Mal.', 'Too bad, maybe next time.'], ['Dann eben nicht.', 'Suit yourself.'],
    ['Du hast das Kleingedruckte gelesen, oder?', 'You read the small print, didn’t you?'], ['Na gut, dann behalte ich es eben.', 'Fine, I’ll just keep it then.'],
  ],
  plague: [
    ['Die Pest geht um … hoffentlich nicht bei mir.', 'The plague is spreading … hopefully not to me.'], ['Hände waschen, alle miteinander!', 'Wash your hands, everybody!'], ['Heute bleibt das Burgtor zu.', 'The castle gate stays shut today.'],
  ],
  botWin: [
    ['Gut gespielt – aber diesmal gehört die Krone mir!', 'Well played – but this time the crown is mine!'], ['Die Krone passt! Danke für die schöne Partie.', 'The crown fits! Thanks for a lovely game.'],
  ],
  humanWin: [
    ['Glückwunsch, Hoheit! Revanche?', 'Congratulations, Your Highness! Rematch?'], ['Die Krone gehört dir. Den Abwasch im Thronsaal übrigens auch.', 'The crown is yours. So is the washing-up in the throne room.'],
  ],
};
// Zusätzliche Sprüche je Schwierigkeit (S.difficulty). Fehlt eine Stufe oder ein Anlass, gelten nur die gemeinsamen Sprüche oben.
// Regel: Kein Spruch darf etwas über verdeckte Karten des Computers verraten.
const SAY_LV = {
  normal: { // gemütlich und ein wenig zerstreut
    turn: [['Bin ich dran? Oh. Ich bin dran!', 'Is it my turn? Oh. It’s my turn!'], ['Moment, ich suche noch meine Brille.', 'One moment, I’m looking for my glasses.'], ['Ich habe einen Plan! Wo habe ich ihn nur hingelegt?', 'I have a plan! Now where did I put it?']],
    joke: [
      ['Mein Berater rät mir zu mehr Weitblick. Also habe ich mich auf einen Stuhl gestellt.', 'My adviser says I need a broader view. So I’m standing on a chair.'],
      ['Ich habe meinem Pferd das Kartenspielen beigebracht. Es gewinnt nie, macht aber ein langes Gesicht.', 'I taught my horse to play cards. It never wins, and it always has a long face.'],
      ['Gestern habe ich einen Turm gebaut. Leider waagerecht. Jetzt ist es ein Flur.', 'I built a tower yesterday. Sideways, sadly. Now it’s a corridor.'],
      ['Mein Koch sagt, die Suppe sei fürstlich. Ich wusste gar nicht, dass ich nach Lauch schmecke.', 'My cook says the soup is princely. I had no idea I taste of leek.'],
      ['Ich habe ein Schaf zum Minister ernannt. Bisher sagt es zu allem Nein. Oder Mäh.', 'I made a sheep my minister. So far it calls every idea baaad.'],
      ['Meine Wachen schlafen im Stehen. Ich nenne es Nachtschicht.', 'My guards sleep standing up. I call it the night shift.'],
    ],
    botCity: [['Huch, das ist ja eine richtige Stadt geworden!', 'Oh my, that turned into a proper city!'], ['Eine Stadt! Hoffentlich finde ich mich darin zurecht.', 'A city! I hope I can find my way around.']],
    botSettlement: [['Ein neues Dorf! Ich nenne es … Dorf.', 'A new village! I shall call it … Village.'], ['Hier war eben noch Wiese. Entschuldigung, liebe Kühe.', 'This was a meadow a moment ago. Sorry, cows.']],
    botVP: [['Ein Punkt! Den hänge ich mir über den Kamin.', 'A point! That’s going above the fireplace.'], ['Steht das gerade? Egal, es zählt.', 'Is that straight? Never mind, it counts.']],
    botToken: [['Für mich? Das wäre doch nicht nötig gewesen!', 'For me? Oh, you shouldn’t have!'], ['Oh, glänzt das schön!', 'Ooh, shiny!']],
    humanToken: [['Och. Ich hatte mich gerade daran gewöhnt, davon zu träumen.', 'Aww. I was just getting used to dreaming about it.'], ['Dir steht es auch gut, muss ich zugeben.', 'It looks good on you too, I must admit.']],
    humanCity: [['Oh, wie hübsch! Darf ich mal zu Besuch kommen?', 'Oh, how pretty! May I come and visit?'], ['So eine will ich auch!', 'I want one of those too!']],
    humanNear: [['Du gewinnst doch nicht etwa? Ich habe gerade erst Tee gekocht!', 'You’re not winning, are you? I’ve only just made tea!'], ['Könntest du kurz mal nichts tun? Danke.', 'Could you do nothing for a bit? Thanks.']],
    botNear: [['Moment, ich gewinne? Ich? Schnell, nichts anfassen!', 'Wait, I’m winning? Me? Quick, nobody touch anything!'], ['Meine Mutter wird so stolz sein.', 'My mother will be so proud.']],
    robbedHuman: [['Oje, dein armes Fürstentum! Soll ich dir einen Tee bringen?', 'Oh dear, your poor principality! Shall I bring you some tea?'], ['Ich war es nicht! Ich habe geschlafen.', 'It wasn’t me! I was asleep.']],
    robbedBot: [['Ich hatte doch extra den Schlüssel unter die Matte gelegt!', 'But I even hid the key under the doormat!'], ['Und ich dachte, das wären Gäste.', 'And I thought they were guests.']],
    attackOk: [['Hat geklappt? Es hat geklappt!', 'It worked? It worked!'], ['Entschuldigung! Na ja, halb.', 'Sorry! Well, half sorry.']],
    attackFail: [['Ich habe die Karte wohl falsch herum gehalten.', 'I must have held the map upside down.'], ['Uff. Tun wir so, als wäre nichts gewesen?', 'Phew. Shall we pretend that never happened?']],
    defended: [['Puh! Das war mehr Glück als Verstand.', 'Phew! That was more luck than judgement.'], ['Was war das für ein Lärm? Ach, du.', 'What was that noise? Oh, it’s you.']],
    hit: [['He! Das hatte ich gerade erst abgestaubt!', 'Hey! I had only just dusted that!'], ['Das sage ich meiner Mutter!', 'I’m telling my mother!']],
    acceptOffer: [['Oh, gern! Hatte ich das auch wirklich dabei?', 'Oh, gladly! Did I really have that on me?'], ['Prima! Tauschen macht Freunde.', 'Splendid! Trading makes friends.']],
    declineOffer: [['Lieber nicht. Beim letzten Tausch bekam ich eine Ziege.', 'Better not. Last time I traded I ended up with a goat.'], ['Hm, nein. Mein Bauch sagt nein. Oder er hat Hunger.', 'Hm, no. My gut says no. Or it’s hungry.']],
    counter: [['Und wenn wir es andersherum machen? Oder schräg?', 'What if we did it the other way round? Or diagonally?']],
    humanDeclined: [['Schade! Ich hatte schon eine Schleife darum gebunden.', 'Pity! I had already tied a bow around it.'], ['Kein Problem. Ich hätte mich auch nicht verstanden.', 'No problem. I wouldn’t have understood me either.']],
    plague: [['Ich bleibe heute im Bett. Rein vorsorglich.', 'I’m staying in bed today. Purely as a precaution.']],
    botWin: [['Gewonnen? Ich? Kann das bitte jemand aufschreiben?', 'I won? Me? Could somebody please write that down?'], ['Ich habe gewonnen! Und ich weiß sogar fast, wie.', 'I won! And I almost know how.']],
    humanWin: [['Hurra, du hast gewonnen! Moment, das ist ja schlecht für mich.', 'Hooray, you won! Wait, that’s bad for me.'], ['Schön war’s! Beim nächsten Mal setze ich die Brille auf.', 'That was fun! Next time I’ll wear my glasses.']],
  },
  hard: { // trockener Kaufmann mit spitzer Zunge
    turn: [['Ich habe nachgerechnet. Zweimal.', 'I’ve done the maths. Twice.'], ['Zeit ist Gold. Und Gold gebe ich ungern aus.', 'Time is gold. And I hate spending gold.'], ['Schau gut hin, das kostet heute nichts.', 'Watch closely, the lesson is free today.']],
    joke: [
      ['Mein Schatzmeister kann keinen Spaß verstehen. Er hat ihn aus dem Haushalt gestrichen.', 'My treasurer doesn’t get jokes. He cut them from the budget.'],
      ['Wie nennt man einen großzügigen Kaufmann? Pleite.', 'What do you call a generous merchant? Broke.'],
      ['Geld allein macht nicht glücklich. Man braucht auch noch Erz.', 'Money can’t buy happiness. You also need ore.'],
      ['Ich habe in Zugbrücken investiert. Es ging ständig auf und ab.', 'I invested in drawbridges. The market kept going up and down.'],
      ['Mein Nachbar wollte Steuern sparen. Jetzt spart er im Verlies auch noch die Miete.', 'My neighbour tried to dodge taxes. In the dungeon he dodges rent as well.'],
      ['Schweigen ist Gold. Deshalb nehme ich fürs Reden Gebühren.', 'Silence is golden. That’s why I charge for talking.'],
    ],
    botCity: [['Eine Stadt. Gute Lage, steigende Preise.', 'A city. Good location, rising prices.'], ['Investition abgeschlossen. Der Ertrag folgt.', 'Investment complete. Returns to follow.']],
    botSettlement: [['Bauland kauft man, bevor es der Nachbar tut.', 'Buy land before your neighbour does.'], ['Neue Siedlung, neue Einnahmen.', 'New settlement, new revenue.']],
    botVP: [['Punkte sind die einzige Währung, die am Ende zählt.', 'Points are the only currency that counts in the end.'], ['Verbuche ich unter „Fortschritt“.', 'I’ll file that under “progress”.']],
    botToken: [['Ein solider Vermögenswert.', 'A solid asset.'], ['Das kommt gleich in die Bücher.', 'Straight into the books with that.']],
    humanToken: [['Geliehen ist nicht geschenkt.', 'Borrowed isn’t given.'], ['Genieß es. Ich berechne später Zinsen.', 'Enjoy it. I’ll charge interest later.']],
    humanCity: [['Ordentlich gebaut. Ich hätte weniger bezahlt.', 'Decent work. I would have paid less.'], ['Eine Stadt? Dann muss ich wohl neu kalkulieren.', 'A city? Then I’d better redo my sums.']],
    humanNear: [['Du wirst mir zu teuer.', 'You’re getting too expensive for me.'], ['Ab jetzt ist jeder deiner Züge schlecht fürs Geschäft.', 'From now on, every move you make is bad for business.']],
    botNear: [['Die Schlussabrechnung liegt schon bereit.', 'The final bill is ready.'], ['Letzte Gelegenheit für Einsprüche.', 'Last call for objections.']],
    robbedHuman: [['Unversichert? Wie leichtsinnig.', 'Uninsured? How careless.'], ['Lagerkosten gespart, würde ich sagen.', 'Think of the storage fees you’ll save.']],
    robbedBot: [['Das schreibe ich ab. Zähneknirschend.', 'I’ll write that off. Through gritted teeth.'], ['Ich verlange eine Quittung!', 'I demand a receipt!']],
    attackOk: [['Eine lohnende Ausgabe.', 'Money well spent.'], ['Betrachte es als feindliche Übernahme.', 'Consider it a hostile takeover.']],
    attackFail: [['Fehlinvestition. Kommt nicht wieder vor.', 'A bad investment. It won’t happen again.'], ['Diesen Posten streichen wir aus der Bilanz.', 'Let’s strike that item from the books.']],
    defended: [['Sicherheit kostet. Aber sie lohnt sich.', 'Security costs. But it pays.'], ['Abgelehnt. Bitte neues Formular ausfüllen.', 'Denied. Please fill in a new form.']],
    hit: [['Das kommt auf deine Rechnung.', 'That’s going on your bill.'], ['Notiert. Mit Datum und Uhrzeit.', 'Noted. With date and time.']],
    acceptOffer: [['Ein fairer Preis. Fast verdächtig.', 'A fair price. Almost suspicious.'], ['Angenommen. Es war mir ein Vergnügen, und ein Gewinn.', 'Accepted. A pleasure, and a profit.']],
    declineOffer: [['Zu diesem Preis? Ich bin Händler, kein Wohltäter.', 'At that price? I’m a merchant, not a charity.'], ['Ich sehe genau, was du damit vorhast. Nein.', 'I can see exactly what you’re up to. No.']],
    counter: [['Dein Angebot war der Anfang. Hier kommt das Geschäft.', 'Your offer was the opening. Here’s the deal.']],
    humanDeclined: [['Der Preis steigt, das weißt du.', 'The price goes up, you know.'], ['Vernünftig. Ärgerlich, aber vernünftig.', 'Sensible. Annoying, but sensible.']],
    plague: [['Schlecht fürs Geschäft. Für jedes.', 'Bad for business. All business.']],
    botWin: [['Die Bilanz stimmt: Krone für mich.', 'The books balance: the crown goes to me.'], ['Danke für das Geschäft. Beehre mich bald wieder.', 'Thank you for your business. Do come again.']],
    humanWin: [['Verrechnet. Das passiert mir selten. Revanche?', 'I miscalculated. That’s rare. Rematch?'], ['Du hast besser gewirtschaftet. Das tut mehr weh als jeder Angriff.', 'You ran things better. That hurts more than any attack.']],
  },
  master: { // ruhig, würdevoll, mit feinem Spott
    turn: [['Geduld ist auch ein Zug.', 'Patience is a move, too.'], ['Ich habe diesen Moment erwartet.', 'I have been expecting this moment.'], ['Beobachte und lerne.', 'Watch and learn.'], ['Die Würfel entscheiden viel. Den Rest entscheide ich.', 'The dice decide much. I decide the rest.']],
    joke: [
      ['Ich habe einmal einen Fehler gemacht. Ich dachte, ich hätte mich geirrt.', 'I made a mistake once. I thought I was wrong.'],
      ['Ich spiele oft gegen mich selbst. Leider ist mein Gegner immer genauso gut.', 'I often play against myself. Sadly, my opponent is always just as good.'],
      ['Ein Ritter fragte mich nach dem Sinn des Lebens. Ich sagte: Siegpunkte.', 'A knight asked me the meaning of life. I said: victory points.'],
      ['Mein Orakel hat gekündigt. Es hat das kommen sehen.', 'My oracle resigned. It saw it coming.'],
      ['Ich verrate dir das Geheimnis des Erfolgs. Erstens: nie alles verraten.', 'Here is the secret of success. First: never tell everything.'],
      ['Drei Weise wollten mich beraten. Jetzt sind es drei Schüler.', 'Three wise men came to advise me. Now I have three students.'],
      ['Mein Zauberer kann Gold in Blei verwandeln. Wir arbeiten noch an der Reihenfolge.', 'My wizard can turn gold into lead. We’re still working on the order.'],
    ],
    botCity: [['Große Städte beginnen mit einem ruhigen Gedanken.', 'Great cities begin with a quiet thought.'], ['Stein auf Stein, ganz ohne Eile.', 'Stone upon stone, without any hurry.']],
    botSettlement: [['Wer weit denkt, braucht Platz.', 'Those who think far ahead need room.'], ['Jede Straße führt irgendwohin. Meine führen zum Ziel.', 'Every road leads somewhere. Mine lead to the goal.']],
    botVP: [['Ein Stein mehr im Mosaik.', 'One more tile in the mosaic.'], ['Schönheit und Nutzen, vereint.', 'Beauty and purpose, united.']],
    botToken: [['Macht wechselt gern zu dem, der sie zu nutzen weiß.', 'Power drifts to those who know how to use it.'], ['Es war nur eine Frage der Zeit.', 'It was only a matter of time.']],
    humanToken: [['Gut gespielt. Nun musst du es auch halten.', 'Well played. Now you have to hold it.'], ['Ein kluger Griff. Ich habe ihn bemerkt.', 'A clever grab. I noticed.']],
    humanCity: [['Ein starker Zug. Endlich wird es interessant.', 'A strong move. At last, this gets interesting.'], ['Du lernst schnell. Das gefällt mir, und auch wieder nicht.', 'You learn quickly. I like that, and then again I don’t.']],
    humanNear: [['Du stehst kurz vor der Krone. Die letzten Schritte sind die schwersten.', 'You are close to the crown. The last steps are the hardest.'], ['Bemerkenswert. Nun gilt meine volle Aufmerksamkeit dir.', 'Remarkable. You now have my full attention.']],
    botNear: [['Das Ende der Partie zeichnet sich ab. Siehst du es auch?', 'The end of the game is taking shape. Do you see it too?'], ['Noch wenige Schritte. Bitte bleib ruhig stehen.', 'A few more steps. Please hold still.']],
    robbedHuman: [['Ein voller Speicher ist eine offene Einladung.', 'A full storehouse is an open invitation.'], ['Verlust ist ein strenger Lehrer.', 'Loss is a strict teacher.']],
    robbedBot: [['Selbst ein Meister kann den Würfeln nicht befehlen.', 'Even a master cannot command the dice.'], ['Besitz vergeht. Mein Ärger auch. Gleich.', 'Possessions fade. So does my anger. Any moment now.']],
    attackOk: [['Der richtige Zug zur richtigen Zeit.', 'The right move at the right time.'], ['Schach. Ach nein, falsches Spiel.', 'Check. Oh no, wrong game.']],
    attackFail: [['Der Gedanke war richtig. Der Würfel nicht.', 'The idea was right. The die was not.'], ['Auch das Glück braucht einmal Übung.', 'Even luck needs practice sometimes.']],
    defended: [['Ein guter Gedanke. Nur nicht gut genug.', 'A good idea. Just not good enough.'], ['Meine Mauern haben schon bessere Einfälle gesehen.', 'My walls have seen better ideas come and go.']],
    hit: [['Touché.', 'Touché.'], ['Das hat gesessen. Meine Anerkennung.', 'That landed. My compliments.']],
    acceptOffer: [['Ein Tausch, bei dem beide lächeln. Ich etwas breiter.', 'A trade that makes us both smile. Me a little wider.'], ['Angenommen. Du wirst dich fragen, warum.', 'Accepted. You’ll be wondering why.']],
    declineOffer: [['Ich habe den Tausch zu Ende gedacht. Du auch?', 'I have thought this trade through to the end. Have you?'], ['Ein verlockender Köder. Nein.', 'Tempting bait. No.']],
    counter: [['Dein Angebot ist ein Anfang. Dies ist ein Tausch.', 'Yours is a beginning. This is a trade.']],
    humanDeclined: [['Eine weise Entscheidung. Vielleicht.', 'A wise decision. Perhaps.'], ['Misstrauen steht dir gut.', 'Suspicion suits you.']],
    plague: [['Vor der Pest sind alle Fürsten gleich.', 'Before the plague, all princes are equal.']],
    botWin: [['Du warst ein würdiger Gegner. Die Krone bleibt dennoch hier.', 'You were a worthy opponent. The crown stays here all the same.'], ['Eine Niederlage gegen den Meister ist auch eine Lektion.', 'Losing to a master is a lesson, too.']],
    humanWin: [['Ich verneige mich. Heute bist du der Meister.', 'I bow to you. Today, you are the master.'], ['Unmöglich. Großartig. Noch eine Partie?', 'Impossible. Magnificent. Another game?']],
  },
};
const SAY_PRIO = { botWin: 3, humanWin: 3, humanNear: 2, botNear: 2, botCity: 2, robbedBot: 2, robbedHuman: 2, attackOk: 2, attackFail: 2, defended: 2, hit: 2 };
// Wählt einen Spruch: meist einen der eigenen Schwierigkeit, sonst einen gemeinsamen. Wiederholt sich erst, wenn alle passenden dran waren.
function sayPick(kind) {
  const own = (SAY_LV[S.difficulty] || {})[kind] || [], all = SAY[kind] || [], pool = [...own, ...all]; if (!pool.length) return null;
  const used = ui.sayUsed || (ui.sayUsed = new Set()), fresh = l => l.filter(x => !used.has(x[0]));
  let list = fresh(Math.random() < 0.65 ? own : all); if (!list.length) list = fresh(pool);
  if (!list.length) { pool.forEach(x => used.delete(x[0])); list = pool.filter(x => !ui.say || x[0] !== ui.say.de); if (!list.length) list = pool; }
  const pick = list[Math.floor(Math.random() * list.length)]; used.add(pick[0]); return pick;
}
function botSay(kind) {
  if (!SET.comments || !vsAI()) return;
  const now = Date.now(), pr = SAY_PRIO[kind] || 1;
  if (ui.say && now - ui.say.t < 3500 && pr <= (ui.say.prio || 1)) return;
  const pick = sayPick(kind); if (!pick) return;
  ui.say = { de: pick[0], en: pick[1], t: now, prio: pr };
  clearTimeout(ui.sayT); ui.sayT = setTimeout(render, 9100);
}
function sayHTML() {
  if (!SET.comments || !vsAI() || !ui.say || Date.now() - ui.say.t > 9000) return '';
  return `<div class="say"><b>${esc(S.players[1].name)}:</b> ${esc(tl(ui.say.de, ui.say.en))}</div>`;
}
function sayFromFx(f) {
  if (!vsAI()) return;
  if (f.t === 'city') botSay(f.player === 1 ? 'botCity' : 'humanCity');
  else if (f.t === 'build' && f.player === 1 && f.key && CARDS[f.key] && CARDS[f.key].vp) botSay('botVP');
  else if (f.t === 'build' && f.player === 1 && f.settle) botSay('botSettlement');
  else if (f.t === 'token' && f.who !== null && f.who !== undefined) botSay(f.who === 1 ? 'botToken' : 'humanToken');
  else if (f.t === 'robbed') botSay(f.player === 1 ? 'robbedBot' : 'robbedHuman');
  else if (f.t === 'attack') botSay(f.by === 1 ? (f.ok ? 'attackOk' : 'attackFail') : (f.ok ? 'hit' : 'defended'));
  else if (f.t === 'plague') botSay('plague');
}
function sayWatchVP() {
  if (!vsAI() || !S) return;
  ui.vpSeen = ui.vpSeen || {};
  const w = winVP();
  for (const i of [0, 1]) { const v = vp(P(i)); if (v >= w - 2 && !ui.vpSeen[i]) { ui.vpSeen[i] = true; if (S.winner === null) botSay(i === 0 ? 'humanNear' : 'botNear'); } }
  if (S.winner !== null && !ui.saidWin) { ui.saidWin = true; botSay(S.winner === 1 ? 'botWin' : 'humanWin'); }
}

