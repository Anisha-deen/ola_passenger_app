const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

function replaceFonts(content) {
  let newContent = content;

  // Replace Typography.fontWeights imports and usages
  newContent = newContent.replace(/Typography\.fontWeights\.bold/g, "Typography.fontFamilies.bold");
  newContent = newContent.replace(/Typography\.fontWeights\.semibold/g, "Typography.fontFamilies.semibold");
  newContent = newContent.replace(/Typography\.fontWeights\.medium/g, "Typography.fontFamilies.medium");
  newContent = newContent.replace(/Typography\.fontWeights\.normal/g, "Typography.fontFamilies.regular");
  newContent = newContent.replace(/Typography\.fontWeights\.extrabold/g, "Typography.fontFamilies.bold"); // mapping extrabold to bold for now

  // Replace literal font weights
  newContent = newContent.replace(/fontWeight:\s*['"]bold['"]/g, "fontFamily: Typography.fontFamilies.bold");
  newContent = newContent.replace(/fontWeight:\s*['"]700['"]/g, "fontFamily: Typography.fontFamilies.bold");
  newContent = newContent.replace(/fontWeight:\s*700/g, "fontFamily: Typography.fontFamilies.bold");
  
  newContent = newContent.replace(/fontWeight:\s*['"]600['"]/g, "fontFamily: Typography.fontFamilies.semibold");
  newContent = newContent.replace(/fontWeight:\s*600/g, "fontFamily: Typography.fontFamilies.semibold");

  newContent = newContent.replace(/fontWeight:\s*['"]500['"]/g, "fontFamily: Typography.fontFamilies.medium");
  newContent = newContent.replace(/fontWeight:\s*500/g, "fontFamily: Typography.fontFamilies.medium");

  newContent = newContent.replace(/fontWeight:\s*['"]normal['"]/g, "fontFamily: Typography.fontFamilies.regular");
  newContent = newContent.replace(/fontWeight:\s*['"]400['"]/g, "fontFamily: Typography.fontFamilies.regular");
  newContent = newContent.replace(/fontWeight:\s*400/g, "fontFamily: Typography.fontFamilies.regular");

  // Fix where fontWeight might have been mapped over without renaming property to fontFamily
  newContent = newContent.replace(/fontWeight:/g, "fontFamily:");

  // Replace default inline font usages
  newContent = newContent.replace(/fontFamily:\s*Typography\.fontWeights/g, "fontFamily: Typography.fontFamilies");

  return newContent;
}

function processDirectory(dir) {
  const files = fs.readdirSync(dir);
  
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      processDirectory(fullPath);
    } else if (stat.isFile() && fullPath.endsWith('.js') && !fullPath.includes('theme\\index.js')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      let updatedContent = replaceFonts(content);
      
      // Inject Typography import if not present and we used Typography
      if (updatedContent.includes('Typography.') && !updatedContent.includes('Typography')) {
         // This is a naive check but since we are sure we might add it:
      }
      if (updatedContent.includes('Typography.fontFamilies') && !content.includes('Typography')) {
        // Find the last import statment
        const importRegex = /import .* from ['"].*['"];?\n/g;
        let match;
        let lastImportIndex = 0;
        while ((match = importRegex.exec(updatedContent)) !== null) {
          lastImportIndex = importRegex.lastIndex;
        }
        
        // determine the relative path to theme
        const relativePath = path.relative(path.dirname(fullPath), path.join(srcDir, 'theme')).replace(/\\/g, '/');
        const importS = `import { Typography } from '${relativePath.startsWith('.') ? relativePath : './' + relativePath}';\n`;
        updatedContent = updatedContent.slice(0, lastImportIndex) + importS + updatedContent.slice(lastImportIndex);
      }

      if (content !== updatedContent) {
        fs.writeFileSync(fullPath, updatedContent, 'utf8');
        console.log(`Updated fonts in: ${fullPath}`);
      }
    }
  }
}

processDirectory(srcDir);
console.log('Done!');
