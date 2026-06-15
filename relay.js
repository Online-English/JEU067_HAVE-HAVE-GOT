// relay.js
const questionsData = { "affirmative": [], "negative": [], "interrogative": [], "short": [] };

const basePossessions = [
    { objSing: "a sports car", objPlur: "fast drones", french: "une voiture de sport / des drones" },
    { objSing: "a new smartphone", objPlur: "VR headsets", french: "un smartphone / des casques VR" },
    { objSing: "a cybernetic arm", objPlur: "laser tools", french: "un bras cybernétique / des outils laser" },
    { objSing: "a security pass", objPlur: "crypto keys", french: "un pass de sécurité / des clés crypto" },
    { objSing: "a red backpack", objPlur: "neon jackets", french: "un sac à dos rouge / des vestes néon" },
    { objSing: "a good laptop", objPlur: "backup drives", french: "un bon ordinateur / des disques de sauvegarde" },
    { objSing: "a clever idea", objPlur: "brilliant plans", french: "une idée intelligente / des plans brillants" },
    { objSing: "a private terminal", objPlur: "access codes", french: "un terminal privé / des codes d'accès" }
];

const subjectsSingular3rd = ["He", "She", "It", "Tom", "Sarah", "The hacker", "My brother", "The operator"];
const subjectsOtherPersons = ["I", "You", "We", "They", "My friends", "The students"];

// 1. AFFIRMATIF (150 Qs)
for (let i = 0; i < 75; i++) {
    let sub = subjectsSingular3rd[i % subjectsSingular3rd.length]; let pos = basePossessions[i % basePossessions.length];
    if (i % 2 === 0) {
        questionsData.affirmative.push({ text: `${sub} ... [HAVE] ${pos.objSing}.`, answer: "has", rule: "Protocole HAVE standard (3e pers. singulier) ➔ He/She/It prennent 'has'." });
    } else {
        questionsData.affirmative.push({ text: `${sub} ... [HAVE GOT] ${pos.objSing}.`, answer: "has got", rule: "Protocole HAVE GOT (3e pers. singulier) ➔ He/She/It prennent 'has got'." });
    }
}
for (let i = 0; i < 75; i++) {
    let sub = subjectsOtherPersons[i % subjectsOtherPersons.length]; let pos = basePossessions[i % basePossessions.length];
    if (i % 2 === 0) {
        questionsData.affirmative.push({ text: `${sub} ... [HAVE] ${pos.objPlur}.`, answer: "have", rule: "Protocole HAVE standard (Pluriels/I/You) ➔ utilisez la base 'have'." });
    } else {
        questionsData.affirmative.push({ text: `${sub} ... [HAVE GOT] ${pos.objPlur}.`, answer: "have got", rule: "Protocole HAVE GOT (Pluriels/I/You) ➔ utilisez 'have got'." });
    }
}

// 2. NÉGATIF (150 Qs)
for (let i = 0; i < 75; i++) {
    let sub = subjectsSingular3rd[i % subjectsSingular3rd.length]; let pos = basePossessions[i % basePossessions.length];
    if (i % 2 === 0) {
        questionsData.negative.push({ text: `${sub} ... [HAVE] ${pos.objSing}.`, answer: `doesn't have`, rule: "Négation avec HAVE standard (Singulier) ➔ utilisez l'auxiliaire 'doesn't' + base verbale 'have'." });
    } else {
        questionsData.negative.push({ text: `${sub} ... [HAVE GOT] ${pos.objSing}.`, answer: `hasn't got`, rule: "Négation avec HAVE GOT (Singulier) ➔ l'auxiliaire porte lui-même la négation : 'hasn't got'." });
    }
}
for (let i = 0; i < 75; i++) {
    let sub = subjectsOtherPersons[i % subjectsOtherPersons.length]; let pos = basePossessions[i % basePossessions.length];
    if (i % 2 === 0) {
        questionsData.negative.push({ text: `${sub} ... [HAVE] ${pos.objPlur}.`, answer: `don't have`, rule: "Négation avec HAVE standard (Pluriel/I/You) ➔ utilisez l'auxiliaire 'don't' + base verbale 'have'." });
    } else {
        questionsData.negative.push({ text: `${sub} ... [HAVE GOT] ${pos.objPlur}.`, answer: `haven't got`, rule: "Négation avec HAVE GOT (Pluriel/I/You) ➔ l'auxiliaire porte lui-même la négation : 'haven't got'." });
    }
}

// 3. INTERROGATIF (150 Qs)
for (let i = 0; i < 75; i++) {
    let sub = subjectsSingular3rd[i % subjectsSingular3rd.length]; let pos = basePossessions[i % basePossessions.length];
    let subText = sub.toLowerCase();
    if (i % 2 === 0) {
        questionsData.interrogative.push({ text: `... ${subText} [HAVE] ${pos.objSing}?`, answer: `Does ${subText} have`, rule: "Question avec HAVE standard (Singulier) ➔ utilisez l'auxiliaire : Does + sujet + have ?" });
    } else {
        questionsData.interrogative.push({ text: `... ${subText} [HAVE GOT] ${pos.objSing}?`, answer: `Has ${subText} got`, rule: "Question avec HAVE GOT (Singulier) ➔ structure inversée directe : Has + sujet + got ?" });
    }
}
for (let i = 0; i < 75; i++) {
    let sub = subjectsOtherPersons[i % subjectsOtherPersons.length]; let pos = basePossessions[i % basePossessions.length];
    let subText = sub === "I" ? "I" : sub.toLowerCase();
    if (i % 2 === 0) {
        questionsData.interrogative.push({ text: `... ${subText} [HAVE] ${pos.objPlur}?`, answer: `Do ${subText} have`, rule: "Question avec HAVE standard (Pluriel/I/You) ➔ utilisez l'auxiliaire : Do + sujet + have ?" });
    } else {
        questionsData.interrogative.push({ text: `... ${subText} [HAVE GOT] ${pos.objPlur}?`, answer: `Have ${subText} got`, rule: "Question avec HAVE GOT (Pluriel/I/You) ➔ structure inversée directe : Have + sujet + got ?" });
    }
}

// 4. RÉPONSES BRÈVES (150 Qs)
for (let i = 0; i < 75; i++) {
    let p = subjectsSingular3rd[i % subjectsSingular3rd.length].toLowerCase();
    if (i % 2 === 0) {
        questionsData.short.push({ text: `Does ${p} have a pass? No, ${p} ... [HAVE]`, answer: "doesn't", rule: "Réponse brève avec HAVE standard ➔ reprenez l'auxiliaire de la question : 'don't' ou 'doesn't'." });
    } else {
        questionsData.short.push({ text: `Has ${p} got a pass? No, ${p} ... [HAVE GOT]`, answer: "hasn't", rule: "Réponse brève avec HAVE GOT ➔ reprenez l'auxiliaire 'hasn't' ou 'haven't' (N'ajoutez jamais 'got' !)." });
    }
}
for (let i = 0; i < 75; i++) {
    let p = subjectsOtherPersons[i % subjectsOtherPersons.length].toLowerCase();
    if (p === "my friends" || p === "the students") p = "they";
    if (i % 2 === 0) {
        questionsData.short.push({ text: `Do ${p === "i" ? "you" : p} have a pass? Yes, ${p} ... [HAVE]`, answer: "do", rule: "Réponse brève affirmative avec HAVE standard ➔ reprenez l'auxiliaire 'do' ou 'does'." });
    } else {
        questionsData.short.push({ text: `Have ${p === "i" ? "you" : p} got a pass? Yes, ${p} ... [HAVE GOT]`, answer: "have", rule: "Réponse brève affirmative avec HAVE GOT ➔ reprenez l'auxiliaire 'have' ou 'has' (Surtout sans le mot 'got')." });
    }
}