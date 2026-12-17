/** @OnlyCurrentDoc */
function onOpen(){
 SlidesApp.getUi().createMenu('Echo 5').addItem('Echo einfügen','echoPanel').addToUi();
}
function echoPanel(){
 SlidesApp.getUi().showSidebar(HtmlService.createHtmlOutputFromFile('Echo').setTitle('Echo 5'));
}
function insertEcho(data,url){
 if(!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(data)||data.length>11000000)throw Error('PNG bis 8 MB wählen.');
 if(url&&!/^https:\/\/godmodeai2025\.github\.io\/Echo\/#(?:join|survey)=[a-f0-9]{32}$/.test(url))throw Error('Öffentlichen Echo-Link verwenden.');
 var deck=SlidesApp.getActivePresentation(), slide=deck.getSelection().getCurrentPage().asSlide();
 var image=slide.insertImage(Utilities.newBlob(Utilities.base64Decode(data.split(',')[1]),'image/png','Echo.png'));
 var width=image.getWidth(),height=image.getHeight(),factor=Math.min(deck.getPageWidth()*.85/width,deck.getPageHeight()*.85/height);
 image.setWidth(width*factor).setHeight(height*factor).setLeft((deck.getPageWidth()-width*factor)/2).setTop((deck.getPageHeight()-height*factor)/2);
 if(url)image.setLinkUrl(url);
}
