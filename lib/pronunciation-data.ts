import type { Level } from './levels'

/** Транскрипция разбита по словам фразы: сколько слов, столько и элементов. */
export interface Phrase { text: string; phonetics: string[] }

export const SHADOW_PHRASES: Record<Level, Phrase[]> = {
  A1: [
    { text: 'Hello my name is Alex',    phonetics: ['həˈloʊ','maɪ','neɪm','ɪz','ˈælɪks'] },
    { text: 'I live in a big city',     phonetics: ['aɪ','lɪv','ɪn','ə','bɪɡ','ˈsɪti'] },
    { text: 'What time is it?',         phonetics: ['wɒt','taɪm','ɪz','ɪt'] },
    { text: 'I like coffee and tea',    phonetics: ['aɪ','laɪk','ˈkɒfi','ænd','tiː'] },
    { text: 'She has a beautiful house',phonetics: ['ʃiː','hæz','ə','ˈbjuːtɪfʊl','haʊs'] },
  ],
  A2: [
    { text: 'Could you help me find the station?',  phonetics: ['kʊd','juː','help','miː','faɪnd','ðə','ˈsteɪʃən'] },
    { text: "I usually wake up at seven o'clock",   phonetics: ['aɪ','ˈjuːʒuəli','weɪk','ʌp','æt','ˈsevən','əˈklɒk'] },
    { text: "The weather is nice today, isn't it?",    phonetics: ['ðə','ˈweðər','ɪz','naɪs','təˈdeɪ','ˈɪznt','ɪt'] },
  ],
  B1: [
    { text: "I've been learning English for two years now",      phonetics: ['aɪv','bɪn','ˈlɜːnɪŋ','ˈɪŋɡlɪʃ','fɔː','tuː','jɪərz','naʊ'] },
    { text: 'If I had more time I would travel the world',        phonetics: ['ɪf','aɪ','hæd','mɔː','taɪm','aɪ','wʊd','ˈtræv(ə)l','ðə','wɜːld'] },
    { text: 'She said she was feeling much better',               phonetics: ['ʃiː','sed','ʃiː','wɒz','ˈfiːlɪŋ','mʌtʃ','ˈbetər'] },
  ],
  B2: [
    { text: 'The results of the study were quite surprising to the researchers',  phonetics: ['ðə','rɪˈzʌlts','əv','ðə','ˈstʌdi','wər','kwaɪt','səˈpraɪzɪŋ','tə','ðə','rɪˈsɜːtʃərz'] },
    { text: 'Despite the rain they decided to go ahead with the outdoor event',   phonetics: ['dɪˈspaɪt','ðə','reɪn','ðeɪ','dɪˈsaɪdɪd','tə','ɡəʊ','əˈhed','wɪð','ðə','ˈaʊtdɔː','ɪˈvent'] },
  ],
  C1: [
    { text: 'The extent to which technology has transformed our daily lives is truly remarkable',       phonetics: ['ðə','ɪkˈstent','tə','wɪtʃ','tekˈnɒlədʒi','hæz','trænsˈfɔːmd','ˈaʊər','ˈdeɪli','laɪvz','ɪz','ˈtruːli','rɪˈmɑːkəb(ə)l'] },
    { text: 'Notwithstanding the challenges the team persevered and ultimately succeeded', phonetics: ['ˌnɒtwɪθˈstændɪŋ','ðə','ˈtʃælɪndʒɪz','ðə','tiːm','ˌpɜːsɪˈvɪəd','ænd','ˈʌltɪmɪtli','səkˈsiːdɪd'] },
  ],
}

export const READ_PARAGRAPHS: Record<Level, string> = {
  A1: 'My name is Anna. I am from Russia. I live in Moscow. I have a cat. Her name is Luna. I love my cat.',
  A2: "Every morning I wake up at seven. I have breakfast and then I go to work. I take the bus. My office is in the city centre. I finish work at five o'clock.",
  B1: "Last summer, I decided to travel to London for the first time. The city was amazing — full of history, culture, and incredible food. I visited the British Museum and took a boat trip on the Thames. It was an unforgettable experience.",
  B2: "Remote work has fundamentally changed how people think about productivity and work-life balance. While some employees thrive in home environments, others struggle with isolation and the blurring of professional boundaries.",
  C1: "The proliferation of digital technologies has engendered profound transformations in societal structures, challenging long-established norms and prompting a re-evaluation of what it means to be connected in the modern era.",
}
