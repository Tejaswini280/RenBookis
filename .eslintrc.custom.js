/**
 * Custom ESLint rules for RenBooks frontend
 * Prevents hard-coded styles and enforces design token usage
 */

const customRules = {
  rules: {
    // Prevent hard-coded colors in JSX and TSX files
    'no-hardcoded-colors': {
      meta: {
        type: 'suggestion',
        docs: {
          description: 'Prevent hard-coded color values. Use design tokens instead.',
          category: 'Best Practices',
          recommended: true,
        },
        fixable: 'code',
        hasSuggestions: true,
        schema: [],
        messages: {
          noHardcodedColors: 'Hard-coded color values are not allowed. Use design tokens from @/styles/tokens.css instead.',
          noHardcodedColorsTemplate: 'Hard-coded color values in template literals are not allowed. Use design tokens instead.',
        },
      },
      create: function(context) {
        const colorRegex = /#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b|rgb\(.*?\)|rgba\(.*?\)|hsl\(.*?\)|hsla\(.*?\)/g;

        // Allow colors in specific files and contexts
        const allowedFiles = [
          'tokens.css',
          'tailwind.config.js',
          'postcss.config.js',
          'chart-theme.js'
        ];

        const allowedProperties = [
          'color', 'backgroundColor', 'borderColor', 'fill', 'stroke'
        ];

        return {
          Literal(node) {
            const fileName = context.getFilename();

            // Skip allowed files
            if (allowedFiles.some(allowed => fileName.includes(allowed))) {
              return;
            }

            // Check if literal contains color values
            if (typeof node.value === 'string' && colorRegex.test(node.value)) {
              // Allow in specific contexts (CSS-in-JS objects)
              const ancestors = context.getAncestors();
              const inStyleObject = ancestors.some(ancestor => {
                return ancestor.type === 'ObjectExpression' &&
                       ancestor.parent &&
                       ancestor.parent.type === 'JSXExpressionContainer';
              });

              if (inStyleObject) {
                // Check if it's in an allowed property
                const property = ancestors.find(ancestor =>
                  ancestor.type === 'Property' &&
                  allowedProperties.includes(ancestor.key.name)
                );

                if (!property) {
                  context.report({
                    node,
                    messageId: 'noHardcodedColors',
                    suggest: [{
                      messageId: 'noHardcodedColors',
                      fix: function(fixer) {
                        return fixer.replaceText(node, 'var(--color-primary-500)');
                      }
                    }]
                  });
                }
              }
            }
          },

          TemplateLiteral(node) {
            const fileName = context.getFilename();

            // Skip allowed files
            if (allowedFiles.some(allowed => fileName.includes(allowed))) {
              return;
            }

            // Check template literal contents
            const fullText = context.getSourceCode().getText(node);
            if (colorRegex.test(fullText)) {
              context.report({
                node,
                messageId: 'noHardcodedColorsTemplate'
              });
            }
          }
        };
      }
    },

    // Enforce button single-line layout
    'button-single-line': {
      meta: {
        type: 'suggestion',
        docs: {
          description: 'Enforce single-line layout for buttons',
          category: 'Best Practices',
          recommended: true,
        },
        fixable: 'code',
        hasSuggestions: true,
        schema: [],
        messages: {
          noFlexLayout: 'Buttons must use inline-flex or flex layout for single-line text.',
          noWhitespaceNoWrap: 'Buttons must include whitespace-nowrap to prevent text wrapping.',
        },
      },
      create: function(context) {
        return {
          JSXElement(node) {
            // Check for button-like elements
            const openingElement = node.openingElement;
            const tagName = openingElement.name.name;

            if (tagName === 'button' || openingElement.attributes.some(attr =>
              attr.type === 'JSXAttribute' &&
              attr.name.name === 'role' &&
              attr.value.value === 'button'
            )) {

              // Check for className or class attributes
              const classAttr = openingElement.attributes.find(attr =>
                attr.name.name === 'className' || attr.name.name === 'class'
              );

              if (classAttr && classAttr.value.type === 'Literal') {
                const classList = classAttr.value.value.split(' ');

                // Check for required classes
                const hasFlex = classList.some(cls => cls.includes('flex'));
                const hasWhitespaceNoWrap = classList.some(cls => cls.includes('whitespace-nowrap'));
                const hasInlineFlex = classList.some(cls => cls.includes('inline-flex'));

                if (!hasInlineFlex && !hasFlex) {
                  context.report({
                    node: openingElement,
                    messageId: 'noFlexLayout',
                    suggest: [{
                      messageId: 'noFlexLayout',
                      fix: function(fixer) {
                        const newClassList = ['inline-flex', ...classList];
                        return fixer.replaceText(classAttr.value, `"${newClassList.join(' ')}"`);
                      }
                    }]
                  });
                }

                if (!hasWhitespaceNoWrap) {
                  context.report({
                    node: openingElement,
                    messageId: 'noWhitespaceNoWrap',
                    suggest: [{
                      messageId: 'noWhitespaceNoWrap',
                      fix: function(fixer) {
                        const newClassList = [...classList, 'whitespace-nowrap'];
                        return fixer.replaceText(classAttr.value, `"${newClassList.join(' ')}"`);
                      }
                    }]
                  });
                }
              }
            }
          }
        };
      }
    },

    // Enforce responsive design patterns
    'responsive-design': {
      meta: {
        type: 'suggestion',
        docs: {
          description: 'Enforce responsive design patterns for layouts',
          category: 'Best Practices',
          recommended: true,
        },
        schema: [],
        messages: {
          nonResponsiveGrid: 'Grid layouts should be responsive. Consider adding breakpoint prefixes (sm:, md:, lg:, xl:).',
        },
      },
      create: function(context) {
        return {
          JSXElement(node) {
            const openingElement = node.openingElement;

            // Check for grid layouts
            const classAttr = openingElement.attributes.find(attr =>
              attr.name.name === 'className' || attr.name.name === 'class'
            );

            if (classAttr && classAttr.value.type === 'Literal') {
              const classList = classAttr.value.value;

              // Flag fixed grid columns without responsive breakpoints
              if (classList.includes('grid-cols-') &&
                  !classList.includes('sm:') &&
                  !classList.includes('md:') &&
                  !classList.includes('lg:') &&
                  !classList.includes('xl:')) {
                context.report({
                  node: openingElement,
                  messageId: 'nonResponsiveGrid'
                });
              }
            }
          }
        };
      }
    },

    // Enforce accessibility attributes
    'accessibility-checks': {
      meta: {
        type: 'problem',
        docs: {
          description: 'Enforce accessibility best practices',
          category: 'Accessibility',
          recommended: true,
        },
        schema: [],
        messages: {
          missingAlt: 'Images must have alt text for accessibility.',
          buttonNoName: 'Buttons must have accessible names through children text or aria-label.',
          inputNoLabel: 'Form inputs should have associated labels. Consider adding aria-label or ensuring a <label> element references this input.',
        },
      },
      create: function(context) {
        return {
          JSXElement(node) {
            const openingElement = node.openingElement;
            const tagName = openingElement.name.name;
            const attributes = openingElement.attributes;

            // Check images for alt text
            if (tagName === 'img') {
              const hasAlt = attributes.some(attr =>
                attr.name.name === 'alt'
              );

              if (!hasAlt) {
                context.report({
                  node: openingElement,
                  messageId: 'missingAlt'
                });
              }
            }

            // Check buttons for accessible names
            if (tagName === 'button') {
              const hasAriaLabel = attributes.some(attr =>
                attr.name.name === 'aria-label' || attr.name.name === 'aria-labelledby'
              );
              const hasChildren = node.children && node.children.length > 0;

              if (!hasAriaLabel && !hasChildren) {
                context.report({
                  node: openingElement,
                  messageId: 'buttonNoName'
                });
              }
            }

            // Check form inputs
            if (['input', 'select', 'textarea'].includes(tagName)) {
              const hasLabel = attributes.some(attr =>
                attr.name.name === 'aria-label' ||
                attr.name.name === 'aria-labelledby'
              );

              const hasId = attributes.some(attr => attr.name.name === 'id');

              if (!hasLabel && hasId) {
                // Check if there's a corresponding label element
                const idAttr = attributes.find(attr => attr.name.name === 'id');
                if (idAttr && idAttr.value.type === 'Literal') {
                  // This is a simplified check - real implementation would need to search the AST
                  context.report({
                    node: openingElement,
                    messageId: 'inputNoLabel'
                  });
                }
              }
            }
          }
        };
      }
    }
  }
};

export default customRules;
