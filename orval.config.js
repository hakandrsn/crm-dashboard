module.exports = {
  'crm-api': {
    input: 'http://localhost:3000/api/docs-json', 
    output: {
      target: './src/api/generated.ts',
      client: 'react-query',
      mode: 'split',
      override: {
        mutator: {
          path: './src/api/axios-instance.ts',
          name: 'customInstance',
        },
      },
    },
  },
};