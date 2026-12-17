exports.capitalize = function capitalize(str){
    let words = str.split(' ')

    words = words.map(word =>{
         let newWord ;
         let rest = word.slice(1,word.length)
         newWord = word.charAt(0).toUpperCase() + rest
         return newWord
    })

    let capitalizedStr = words.join(' ')

    return capitalizedStr;
}