pipeline {
    agent { label 'notas-docker' }

    options {
        skipDefaultCheckout()
        disableConcurrentBuilds()
        timeout(time: 15, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '20'))
    }

    stages {
        stage('Clonar repositorio') {
            steps {
                deleteDir()
                checkout scm
                script {
                    env.IMAGE_TAG = sh(script: 'git rev-parse --short=12 HEAD', returnStdout: true).trim()
                }
                sh 'git log -1 --oneline'
            }
        }

        stage('Instalar dependencias') {
            steps {
                sh 'npm ci --no-audit --no-fund'
            }
        }

        stage('Pruebas y cobertura') {
            steps {
                sh 'npm run test:coverage'
            }
            post {
                always {
                    archiveArtifacts artifacts: 'coverage/lcov.info,coverage/lcov-report/**', allowEmptyArchive: true
                }
            }
        }

        stage('Construir imagen Docker') {
            steps {
                sh 'docker build --progress=plain -t "api-notas:$IMAGE_TAG" .'
                sh 'docker image inspect --format="{{.Id}}" "api-notas:$IMAGE_TAG"'
            }
        }
    }
}
