const scenes = [
  {
    year: 1992,
    title: 'The blue step',
    scene:
      'At seven I needed a wooden step to see over the ticket counter at the Marlow. Dad painted it blue and wrote my name underneath. For years I thought every child in town had a step of their own.',
    detail: 'blue wooden step',
    question: 'Who else might have used the step?',
    theme: 'family',
  },
  {
    year: 1993,
    title: 'Two for one',
    scene:
      'My brother Kit found a roll of yellow tickets in the kitchen. We sold them on the seawall for a nickel each. That night Dad let every single customer in and made us sit through the newsreel twice.',
    detail: 'roll of yellow tickets',
    question: 'What lesson did Dad think we would take from the newsreel?',
    theme: 'family',
  },
  {
    year: 1994,
    title: 'A better ending',
    scene:
      'I met Jo on the floor behind the last row. We were both looking for the same silver earring. On the walk home she invented a better ending for the movie and gave me the earring to keep.',
    detail: 'one silver earring',
    question: 'Whose earring did we think we had found?',
    theme: 'friendship',
  },
  {
    year: 1995,
    title: 'The chalk arrow',
    scene:
      'Dad drew a white arrow on the brick by the stage door. Each month I watched him move it a little higher. When my class came to measure the tides, the teacher copied his mark into her notebook.',
    detail: 'white chalk arrow',
    question: 'What did the arrow actually measure?',
    theme: 'learning',
  },
  {
    year: 1996,
    title: 'Sunday matinee',
    scene:
      'The cannery closed that spring. For six Sundays the Marlow charged a can of food for admission. I stacked tins behind the screen and watched a man in a pressed shirt take one down after the lights went out.',
    detail: 'tins behind the screen',
    question: 'What arrangements had been made for collecting the food?',
    theme: 'community',
  },
  {
    year: 1997,
    title: 'The quiet reel',
    scene:
      'Jo and I threaded a borrowed projector in the laundry room. The picture came up upside down and perfectly silent. Mum brought in three chairs, turned the light off and stayed until the film ran out.',
    detail: 'upside-down sailboat',
    question: 'Why did Mum let the film run upside down?',
    theme: 'learning',
  },
  {
    year: 1998,
    title: 'Sand in the piano',
    scene:
      'We lifted the lid of the Marlow piano and found sand between the keys. Dad said the sea had been inside once before. I asked when, and he sent me to find Kit and the vacuum cleaner.',
    detail: 'sand between piano keys',
    question: 'Which flood, if any, was Dad remembering?',
    theme: 'family',
  },
  {
    year: 1999,
    title: 'The last bus',
    scene:
      'After the late show I saw the bus driver circle the block twice while Jo finished sweeping. She climbed aboard without paying. The next morning someone had left a bag of lemons in the ticket booth.',
    detail: 'paper bag of lemons',
    question: 'How did the driver know when Jo would finish?',
    theme: 'community',
  },
  {
    year: 2000,
    title: 'Six frames missing',
    scene:
      'I made my first splice in the projection booth. Six frames of a woman reaching for a door fell into my palm. Jo glued them into a birthday card and wrote that we would never know if she went in.',
    detail: 'six frames of film',
    question: 'What did Jo see in the missing gesture?',
    theme: 'friendship',
  },
  {
    year: 2001,
    title: 'Closing cash',
    scene:
      'The till came up twelve dollars short on my first night alone. I counted it four times. Dad put his own money in the drawer and wrote the number twelve on the calendar in the kitchen.',
    detail: 'penciled twelve',
    question: 'What did Dad use the calendar to track?',
    theme: 'work',
  },
  {
    year: 2002,
    title: 'The lighthouse scholarship',
    scene:
      'I won a small scholarship for a drawing of the old lighthouse. Mum taped the letter beside the phone. For the next week she kept passing me the receiver before I could hear who had called.',
    detail: 'letter beside the phone',
    question: 'Who had Mum told about the scholarship?',
    theme: 'learning',
  },
  {
    year: 2003,
    title: 'Platform four',
    scene:
      'Jo took the morning train inland. I carried her suitcase as far as the yellow line. Through the window she held up a folded map with two circles on it, but the glass reflected my own face over the names.',
    detail: 'two circles on a map',
    question: 'Which places might Jo have been pointing to?',
    theme: 'friendship',
  },
  {
    year: 2004,
    title: 'Night inventory',
    scene:
      'At the city library I spent my first winter counting photographs in gray boxes. My supervisor insisted I leave a space wherever a print was missing. By February I knew the gaps in one wedding better than the faces.',
    detail: 'gap in a wedding album',
    question: 'What could the order of those gaps tell us?',
    theme: 'work',
  },
  {
    year: 2005,
    title: 'A name in pencil',
    scene:
      "I found a photograph of the Marlow filed under a different town. The lettering on the marquee was unmistakable. When I turned it over, the name in pencil was my mother's, in handwriting I had never seen.",
    detail: 'penciled name on a print',
    question: 'What connection did Mum have to the photograph?',
    theme: 'family',
  },
  {
    year: 2006,
    title: 'The interview',
    scene:
      'I recorded Dad talking about his first job for a library project. He described the price of every seat in the house. When I played it back, I could hear Kit whispering the numbers just before Dad said them.',
    detail: 'small red recording light',
    question: 'How did Kit know which numbers would come next?',
    theme: 'learning',
  },
  {
    year: 2007,
    title: 'The spare key',
    scene:
      'A new padlock appeared on the Marlow stage door. Dad mailed me a brass key in an envelope without a note. I lived four hours away and Kit still lived above the cinema.',
    detail: 'brass key in an envelope',
    question: 'Who else had a copy of the key?',
    theme: 'family',
  },
  {
    year: 2008,
    title: 'The empty seats',
    scene:
      'During the flood, we opened the Marlow as a shelter. By midnight the lobby was packed. Dad stood in the aisle with a flashlight, turning people away from three dry rows. I could see him counting the empty seats again and again.',
    detail: 'three empty rows of red seats',
    question: 'What would explain why Dad kept those rows empty?',
    theme: 'community',
  },
  {
    year: 2009,
    title: 'The water line',
    scene:
      'I went home to help strip the wallpaper. Jo was there with a camera, photographing every room at knee height. She asked me to keep my shoes in one shot and step out of all the others.',
    detail: 'a dark line across wallpaper',
    question: 'What did Jo need my shoes to show?',
    theme: 'friendship',
  },
  {
    year: 2010,
    title: 'Paper boats',
    scene:
      'At the library we put out a box for flood stories. I opened it on Friday and found eleven paper boats folded from the forms. Each had a street number written along the hull in blue ink.',
    detail: 'eleven folded paper boats',
    question: 'Did the numbers identify people, places or something else?',
    theme: 'community',
  },
  {
    year: 2011,
    title: 'The duplicate',
    scene:
      'I scanned a photograph of the flood shelter twice. On the second pass a pale shape in the aisle disappeared. I cleaned the glass and kept both files, though the catalog only had room for one.',
    detail: 'pale shape in the aisle',
    question: 'What might account for the difference between the scans?',
    theme: 'work',
  },
  {
    year: 2012,
    title: 'On the record',
    scene:
      'Jo sat across from me in the sound booth and told a story about a rescue boat. Halfway through she asked me to switch off the recorder. We spent the next hour talking about the cost of roof tiles.',
    detail: 'dark recording light',
    question: 'Which part of the conversation did Jo want to keep private?',
    theme: 'friendship',
  },
  {
    year: 2013,
    title: 'One last screening',
    scene:
      'Dad sold the Marlow to a neighborhood trust. I watched him carry the blue step out under his arm. At the last screening he bought a ticket at full price and sat in the front row alone.',
    detail: 'ticket stub on a blue step',
    question: 'What did buying a ticket mean to Dad that night?',
    theme: 'family',
  },
  {
    year: 2014,
    title: 'The listening bench',
    scene:
      'We installed headphones on a bench beside the sea. Visitors could hear a minute of local history by pressing a button. I saw one woman press it nine times, her thumb resting on the button between plays.',
    detail: 'green button on a bench',
    question: 'What might have brought the woman back to the same recording?',
    theme: 'community',
  },
  {
    year: 2015,
    title: 'A longer pause',
    scene:
      'I taught a class on recording interviews. One student let a silence stretch for nearly a minute. Just as I reached to stop the exercise, the man across from her started singing a lullaby.',
    detail: 'a minute of flat waveform',
    question: 'What changed for the singer during the silence?',
    theme: 'learning',
  },
  {
    year: 2016,
    title: 'The cut',
    scene:
      'My manager asked me to shorten an interview for an exhibition. I trimmed a laugh from the end of a sentence. At the opening, three visitors asked why the speaker sounded so angry.',
    detail: 'a strip of edited audio',
    question: 'How much of the change in tone came from that edit?',
    theme: 'work',
  },
  {
    year: 2017,
    title: 'The borrowed ladder',
    scene:
      'Jo borrowed my ladder to repaint the Marlow sign. I arrived with sandwiches and found her tracing the old lettering onto brown paper. The new sign went up a week later in an entirely different hand.',
    detail: 'lettering on brown paper',
    question: 'What did Jo plan to do with the tracing?',
    theme: 'friendship',
  },
  {
    year: 2018,
    title: 'Ten years later',
    scene:
      'At the flood anniversary dinner, Kit told a story about sleeping in the projection booth. I remembered him driving people to higher ground all night. Mum put a second helping of potatoes on both our plates.',
    detail: 'two plates of potatoes',
    question: 'Which parts of that night could Kit and I each have witnessed?',
    theme: 'family',
  },
  {
    year: 2019,
    title: 'The unmarked box',
    scene:
      'I inherited a carton of tapes from a retiring archivist. Half bore dates and the rest had colored dots. The first two green tapes began with the same sound of a spoon tapping glass.',
    detail: 'green dots on cassette cases',
    question: 'What system might the archivist have used to sort the tapes?',
    theme: 'work',
  },
  {
    year: 2020,
    title: 'A film on brick',
    scene:
      'When the cinema closed, we projected short films on its outside wall. I counted twelve people watching from apartment windows. Halfway through, the lights in three kitchens began to blink in time with the music.',
    detail: 'three blinking kitchen windows',
    question: 'How did the people in those kitchens coordinate, if at all?',
    theme: 'community',
  },
  {
    year: 2021,
    title: 'The new caption',
    scene:
      'I learned to write captions for sounds without words. Jo read my draft and crossed out the word lonely before foghorn. We played the same ten seconds over coffee until the sound became almost funny.',
    detail: 'one word crossed out',
    question: 'What did the word lonely add to the recording?',
    theme: 'learning',
  },
  {
    year: 2022,
    title: 'Red upholstery',
    scene:
      'Kit and I took Dad to see the refurbished Marlow. He ran two fingers along the seam of a red seat and asked who had paid for the thread. Kit knew the answer straight away.',
    detail: 'a seam in red upholstery',
    question: 'How involved had Kit been in the refurbishment?',
    theme: 'family',
  },
  {
    year: 2023,
    title: 'The side entrance',
    scene:
      'At a public meeting I showed a drawing of the old cinema exits. A retired usher drew a door in the margin with a blue marker. Three people in the room immediately asked for a copy.',
    detail: 'blue door in the margin',
    question: 'When might the usher have used that entrance?',
    theme: 'community',
  },
  {
    year: 2024,
    title: "Jo's contact sheet",
    scene:
      'Jo brought over a contact sheet from the winter after the flood. I recognized my shoes in the corner of one frame. She had circled a bent nail in the floorboard just beyond my left toe.',
    detail: 'a circled nail on film',
    question: 'When did Jo first notice the nail?',
    theme: 'friendship',
  },
  {
    year: 2025,
    title: 'The corrections book',
    scene:
      'We left a blank book at the archive desk for visitors to correct our captions. I opened it after a school visit and found two different names for the same woman, both written in the same careful script.',
    detail: 'two names in careful script',
    question: 'Where did the writer find those two names?',
    theme: 'work',
  },
  {
    year: 2026,
    title: 'The second track',
    scene:
      'I played Dad the interview we made twenty years ago. He heard Kit whispering and asked me to turn the volume up. We listened again, this time following the quieter voice all the way to the end.',
    detail: 'two voices on a waveform',
    question: 'What did Dad hear this time that I had missed?',
    theme: 'family',
  },
];
const lines = [
  [
    'Dad wrote a name where nobody in line could see it.',
    'Maybe the step was a way to invite his kid into the family business.',
    'A name underneath wouldn’t stop another child from using it.',
    'I’d ask Kit if he had to stand on tiptoe, too.',
  ],
  [
    'Dad honored every ticket, even the ones sold outside.',
    'Maybe he wanted the kids to see what they’d sold.',
    'It might have been simpler to keep them in sight until closing.',
    'What was actually in that newsreel?',
  ],
  [
    'They were looking for one earring together before they were friends.',
    'I think Jo turned a lost object into a reason to walk home together.',
    'She may have thought the earring belonged to the narrator.',
    'I’d ask what made them both start searching.',
  ],
  [
    'The mark moved each month, even though the wall stayed put.',
    'Dad might have kept his own record of the highest tides.',
    'The teacher copying it doesn’t tell us what Dad intended.',
    'Let’s compare the dates of the marks with tide records.',
  ],
  [
    'The man waited until the lights went out.',
    'Maybe the dark gave people a way to take food privately.',
    'He could also have been helping pack the donations.',
    'Did anyone explain the collection plan before the movie?',
  ],
  [
    'Mum brought three chairs. She planned to watch with them.',
    'I think she wanted their first screening to feel like a real show.',
    'She might have been just as puzzled by the projector.',
    'I’d ask what happened the next time they threaded the film.',
  ],
  [
    'Dad answered a question about the past with a cleaning job.',
    'Maybe he was trying to avoid an upsetting memory.',
    'A piano in a seaside town could collect sand without a flood.',
    'Are there old repair receipts for that piano?',
  ],
  [
    'The bus circled twice. The lemons appeared the next morning.',
    'I wonder if Jo and the driver traded fruit for a lift.',
    'We don’t know that the lemons had anything to do with the bus.',
    'Was circling the block part of that route?',
  ],
  [
    'Jo kept the part of the film that would otherwise be thrown away.',
    'I think Jo liked the moment when either ending was possible.',
    'Maybe the joke was about losing six frames on a first try.',
    'I’d look at the frame just after the splice.',
  ],
  [
    'The number went on the kitchen calendar, outside the cinema.',
    'Maybe Dad wanted to track how often he covered the till.',
    'A twelve on a calendar could be about something else entirely.',
    'Did he write other amounts on other days?',
  ],
  [
    'Mum kept the letter right beside the phone.',
    'Maybe she wanted her kid to hear the congratulations firsthand.',
    'The calls might have been about scholarship paperwork.',
    'I’d ask who the first caller was.',
  ],
  [
    'The narrator saw two circles but couldn’t read the names.',
    'It sounds like an invitation to plan a visit.',
    'They could just mark the two ends of the train line.',
    'Does Jo still have that map?',
  ],
  [
    'The supervisor wanted an empty space for every missing print.',
    'Maybe the gaps were a record of photos the family took back.',
    'A gap might be a numbering error instead of a missing moment.',
    'I’d check the negative strips against the box list.',
  ],
  [
    'The cinema was recognizable even though the town was wrong.',
    'Maybe Mum took the picture and someone credited her.',
    'The name could also be the person who donated it.',
    'Do other prints have the same handwriting?',
  ],
  [
    'Kit’s voice comes just before Dad’s. You can hear both.',
    'Maybe Kit was helping Dad remember the old prices.',
    'They might both have known the same sales pitch by heart.',
    'I’d listen for a time Dad gives a different price.',
  ],
  [
    'The key traveled four hours away from the door it opened.',
    'It feels like Dad was making sure there was always a way home.',
    'Mailing a backup key away from the building is practical, too.',
    'I’d ask Kit whether the lock came with spare keys.',
  ],
  [
    'He kept counting. He didn’t just rope off the rows and leave.',
    'Maybe he was saving seats for people still on the way.',
    'Dry seats don’t tell us if the floor underneath was safe.',
    'I’d check the shelter log for a group arriving after midnight.',
  ],
  [
    'Jo kept the shoes in one photo and cleared all the others.',
    'They might have given her a scale for the height of the water.',
    'Or the shoes marked the spot where she wanted to start.',
    'I’d compare the framing of that photo with the next one.',
  ],
  [
    'There were eleven boats, each made from a form.',
    'Maybe someone was mapping a route through the flooded streets.',
    'A street number alone doesn’t tell us who folded the paper.',
    'Do the numbers follow one street or several?',
  ],
  [
    'The shape disappeared before the narrator cleaned the glass.',
    'I suspect something shifted between passes.',
    'A change in scanner settings could do that, too.',
    'I’d compare the two files’ exposure settings.',
  ],
  [
    'Jo asked for the recorder to stop. The conversation kept going.',
    'Maybe she wanted a friend to listen without creating a record.',
    'We can’t infer what she wanted to keep private from the subject alone.',
    'I’d ask Jo what, if anything, she wants shared.',
  ],
  [
    'Dad kept the blue step, but he paid the new owners for his seat.',
    'Buying a ticket might have been his first act as a regular customer.',
    'Or he wanted the trust to have his money on opening night.',
    'Did he sit in the same place the next time?',
  ],
  [
    'She kept a thumb on the button between plays.',
    'Maybe she recognized a voice she hadn’t heard in years.',
    'Wind off the water could make a quiet recording hard to hear.',
    'I’d listen to the bench recording on a windy day.',
  ],
  [
    'The interviewer let nearly a minute pass without another prompt.',
    'The silence may have given him time to remember the tune.',
    'He could have been waiting for the interviewer to join in.',
    'Did anyone ask him why he chose that lullaby?',
  ],
  [
    'Three people heard anger in the edited clip.',
    'I think the laugh made the line sound affectionate.',
    'The rest of the exhibit might have changed how people heard it.',
    'I’d play both versions in a different order for two groups.',
  ],
  [
    'Jo traced the old letters before anything was painted over.',
    'Maybe the tracing was her way of keeping the original sign.',
    'The painter could simply have changed the design later.',
    'I’d look for the tracing in the cinema’s archive.',
  ],
  [
    'Kit remembered sleep. The narrator remembered him driving.',
    'He could have rested between trips, outside the narrator’s view.',
    'After ten years, two different nights might have blurred together.',
    'I’d put the trips in order before trying to reconcile them.',
  ],
  [
    'Two green tapes start with a spoon tapping glass.',
    'Maybe green was the archivist’s code for dinner speeches.',
    'Those two tapes could be copies of one event.',
    'Do the voices match after the tapping stops?',
  ],
  [
    'Three kitchens blinked in time with the same music.',
    'I think the neighbors were making their own light show.',
    'With a shared beat, nobody needed to plan it together.',
    'Did the lights change with the next song?',
  ],
  [
    'Jo took out one word and left the sound itself alone.',
    'Maybe she wanted listeners to choose their own feeling.',
    'The word could tell us something about the writer that day.',
    'I’d try the clip with each caption and ask what people heard.',
  ],
  [
    'Kit answered a surprisingly specific question without hesitating.',
    'Maybe he helped raise money for the new seats.',
    'He could simply have read the donor plaque on the way in.',
    'Does the refurbishment program mention who paid for materials?',
  ],
  [
    'The usher drew a door beyond the edge of the plan.',
    'I wonder if it was a staff entrance left off the public map.',
    'The usher may remember an earlier version of the building.',
    'I’d compare dated plans with the years the usher worked there.',
  ],
  [
    'The nail is circled beside the same shoes Jo photographed in 2009.',
    'Maybe Jo wanted the shoes there to show the size of the nail.',
    'She could have spotted it years later while sorting the prints.',
    'Is the circle on the original sheet or a later copy?',
  ],
  [
    'Both names are in the same handwriting.',
    'One pupil may have been recording two people’s answers.',
    'A person can also use different names over a lifetime.',
    'I’d keep both names until we can trace each source.',
  ],
  [
    'Dad asked to turn the volume up when he heard Kit.',
    'Maybe after twenty years he wanted to hear his son’s younger voice.',
    'He might simply have wanted to check what Kit said first.',
    'I’d ask Dad which moment he wanted to replay.',
  ],
];
